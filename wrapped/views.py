import json
import unicodedata

from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.templatetags.static import static
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods, require_POST

from .models import Slide, WrappedConfig

DEFAULT_CHART_COLORS = [
    '#1DB954',
    '#FF4B6E',
    '#F59E0B',
    '#38BDF8',
    '#A855F7',
    '#EC4899',
]


def _get_active_config():
    return WrappedConfig.objects.filter(is_active=True).first() or WrappedConfig.objects.first()


def _serialize_slides(slides):
    serialized = []
    for slide in slides:
        items = list(slide.items.all())
        chart_data = {
            'labels': [
                f'{item.emoji} {item.label}'.strip() if item.emoji else item.label
                for item in items
            ],
            'values': [item.value for item in items],
            'displayValues': [
                item.display_value or (int(item.value) if item.value.is_integer() else item.value)
                for item in items
            ],
            'colors': [
                item.color or DEFAULT_CHART_COLORS[idx % len(DEFAULT_CHART_COLORS)]
                for idx, item in enumerate(items)
            ],
        }
        soulmate_photos = []
        soulmate_rows = []
        if slide.slide_type == Slide.TYPE_SOULMATE:
            for item in items:
                if item.get_image_url():
                    soulmate_photos.append(item)
                else:
                    parts = [p.strip() for p in (item.display_value or '').split('|')]
                    soulmate_rows.append({
                        'emoji': item.emoji,
                        'label': item.label,
                        'left': parts[0] if len(parts) > 0 else '',
                        'right': parts[1] if len(parts) > 1 else '',
                    })

        nachito_neutral = ''
        nachito_happy = ''
        if slide.slide_type == Slide.TYPE_NACHITO:
            for item in items:
                label_low = (item.label or '').lower()
                if 'feliz' in label_low or 'riendo' in label_low:
                    nachito_happy = item.get_image_url()
                elif item.get_image_url() and not nachito_neutral:
                    nachito_neutral = item.get_image_url()
            if not nachito_happy and len(items) > 1:
                nachito_happy = items[1].get_image_url()

        cinema_slots = []
        if slide.slide_type == Slide.TYPE_CINEMA:
            for idx, item in enumerate(items, start=1):
                clips = []
                if item.get_image_url():
                    clips.append(item.get_image_url())
                extra_path = (item.display_value or '').strip()
                if extra_path:
                    clips.append(static(extra_path.lstrip('/')))
                cinema_slots.append({
                    'rank': idx,
                    'label': item.label,
                    'clips': clips,
                    'clips_json': json.dumps(clips),
                })

        serialized.append({
            'obj': slide,
            'items': items,
            'soulmate_photos': soulmate_photos,
            'soulmate_rows': soulmate_rows,
            'nachito_neutral': nachito_neutral,
            'nachito_happy': nachito_happy,
            'cinema_slots': cinema_slots,
            'chart_json': json.dumps(chart_data),
        })
    return serialized


@require_http_methods(['GET', 'POST'])
def wrapped_lock(request):
    config = _get_active_config()
    if not config or not config.access_code:
        return redirect('wrapped:home')

    error = ''
    if request.method == 'POST':
        entered = (request.POST.get('code') or '').strip()
        if entered.lower() == config.access_code.strip().lower():
            request.session['wrapped_unlocked'] = config.access_code
            return redirect('wrapped:home')
        error = 'Mmm, esa no es la clave. Intenta de nuevo.'

    return render(request, 'wrapped/lock.html', {
        'config': config,
        'error': error,
    })


def wrapped_home(request):
    config = _get_active_config()
    if config and config.access_code:
        if request.session.get('wrapped_unlocked') != config.access_code:
            return redirect('wrapped:lock')

    slides = list(Slide.objects.filter(is_published=True).prefetch_related('items'))
    first_slide_audio = slides[0].get_audio_url() if slides else ''
    default_audio_url = config.background_music.url if config and config.background_music else ''
    initial_audio_url = first_slide_audio or default_audio_url
    has_any_audio = bool(initial_audio_url or any(s.get_audio_url() for s in slides))

    now = timezone.now()
    unlock_at = config.unlock_at if config else None
    bypass_timer = request.GET.get('preview') == '1' or bool(
        request.session.get('timer_bypassed')
    )
    is_timer_locked = bool(unlock_at and now < unlock_at and not bypass_timer)

    return render(request, 'wrapped/index.html', {
        'config': config,
        'slides': _serialize_slides(slides),
        'has_any_audio': has_any_audio,
        'initial_audio_url': initial_audio_url,
        'default_audio_url': default_audio_url,
        'is_timer_locked': is_timer_locked,
        'unlock_at_ms': str(int(unlock_at.timestamp() * 1000)) if unlock_at else '0',
        'server_now_ms': str(int(now.timestamp() * 1000)),
    })


@csrf_exempt
@require_POST
def timer_unlock(request):
    entered = unicodedata.normalize(
        'NFC',
        (request.POST.get('code') or '').strip(),
    ).lower()
    is_ajax = request.headers.get('X-Requested-With') == 'XMLHttpRequest'

    if entered == 'pesuña':
        request.session['timer_bypassed'] = True
        if is_ajax:
            return JsonResponse({'ok': True})
        return redirect('wrapped:home')

    if is_ajax:
        return JsonResponse({'ok': False, 'error': 'Clave incorrecta.'}, status=403)
    return redirect('wrapped:home')
