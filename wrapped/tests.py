from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

from wrapped.models import Slide, SlideItem, WrappedConfig


class WrappedViewsTests(TestCase):
    def setUp(self):
        self.config = WrappedConfig.objects.create(
            title='Nuestro 2026',
            recipient_name='Mi Amor',
            year_label='2026',
        )
        self.slide = Slide.objects.create(
            order=1,
            slide_type=Slide.TYPE_CHART_BAR,
            title='Salidas',
        )
        SlideItem.objects.create(slide=self.slide, order=1, label='Cafés', value=10)

    def test_home_renders_slides(self):
        response = self.client.get(reverse('wrapped:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Salidas')

    def test_cover_renders_persistent_audio_and_brand(self):
        Slide.objects.create(
            order=0,
            slide_type=Slide.TYPE_COVER,
            theme=Slide.THEME_WRAP_AURORA,
            kicker='',
            title='Bienvenida Monita a PesuñitaWrapped 2026',
            subtitle='Mi regalo especial para mi niña, a pesar de la distancia',
            static_image='images/PesuñaManos.jpeg',
            static_audio='audio/The Smiths - There Is A Light That Never Goes Out (Official Audio).mp3',
        )
        response = self.client.get(reverse('wrapped:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'PesuñitaWrapped')
        self.assertContains(response, 'wrapped-year-ghost')
        self.assertContains(response, 'art-checker')
        self.assertContains(response, 'Mi regalo especial para mi niña, a pesar de la distancia')
        self.assertNotContains(response, '</script></script>')
        self.assertNotContains(response, 'EDICIÓN ESPECIAL')
        self.assertContains(response, 'id="wrappedAudio"')
        self.assertContains(response, 'id="giftOverlay"')
        self.assertContains(response, 'Para: Monita<br>De: Tu novio')
        self.assertNotContains(response, 'gift-tag-title')
        self.assertNotContains(response, 'giftProgressFill')

    def test_gallery_slide_renders_photos_and_audio(self):
        gallery = Slide.objects.create(
            order=2,
            slide_type=Slide.TYPE_GALLERY,
            theme=Slide.THEME_WRAP_OP,
            subtitle='Para mi niña hermosa, como regalo te presento nuestro PesuñitaWrapped 2026, con todos nuestros momentos juntitos del año.',
            static_audio='audio/Amor Mio.mp3',
        )
        SlideItem.objects.create(slide=gallery, order=1, label='Momento 1', static_image='images/slide2-1.jpeg')
        response = self.client.get(reverse('wrapped:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'slide2-1.jpeg')
        self.assertContains(response, 'Amor%20Mio.mp3')
        self.assertContains(response, 'Desliza hacia arriba o hacia abajo')
        self.assertNotContains(response, 'gallery-counter-pill')
        self.assertNotContains(response, 'id="nextBtn"')

    def test_carousel_slide_renders_frames_and_daniel_audio(self):
        carousel = Slide.objects.create(
            order=3,
            slide_type=Slide.TYPE_CAROUSEL,
            theme=Slide.THEME_WRAP_CREAM,
            subtitle='Me regalaste un año hermoso juntitos, lleno de recuerdos, risas, comidas y emociones que no olvidaré nunca',
            static_audio='audio/Daniel, Me Estás Matando - Es Verdad (Video Oficial).mp3',
            audio_start_seconds=3,
        )
        SlideItem.objects.create(slide=carousel, order=1, label='Recuerdo 1', static_image='images/slide3_1.jpeg')
        response = self.client.get(reverse('wrapped:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'slide3_1.jpeg')
        self.assertContains(response, 'orbit-frame')
        self.assertContains(response, 'Daniel')
        self.assertContains(response, 'data-audio-start="3"')

    def test_soulmate_slide_renders_two_photos_and_reveal(self):
        soulmate = Slide.objects.create(
            order=4,
            slide_type=Slide.TYPE_SOULMATE,
            theme=Slide.THEME_WRAP_SOULMATE,
            kicker='',
            title='100% de coincidencia de pesuñita',
            subtitle='',
            static_audio='audio/Dannylux - Nuestra Felicidad [Official Audio Visualizer].mp3',
        )
        SlideItem.objects.create(slide=soulmate, order=1, label='Génesis', static_image='images/slide4_alma1.jpeg')
        SlideItem.objects.create(slide=soulmate, order=2, label='Fabián', static_image='images/slide4_alma2.jpeg')
        SlideItem.objects.create(slide=soulmate, order=3, label='Nombre', display_value='Génesis | Fabián')
        SlideItem.objects.create(slide=soulmate, order=4, label='Signo', display_value='Tauro ♉ | Libra ♎')
        SlideItem.objects.create(slide=soulmate, order=5, label='Edad', display_value='19 años | 20 años')
        SlideItem.objects.create(slide=soulmate, order=6, label='Olor a pesuñita', display_value='100% | 100%')
        response = self.client.get(reverse('wrapped:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'slide4_alma1.jpeg')
        self.assertContains(response, 'slide4_alma2.jpeg')
        self.assertContains(response, 'Encontré mi alma gemela')
        self.assertContains(response, '100% de coincidencia de pesuñita')
        self.assertContains(response, 'Olor a pesuñita')
        self.assertNotContains(response, 'compare-header')
        self.assertNotContains(response, 'TU ALMA GEMELA')
        self.assertContains(response, 'Génesis')
        self.assertContains(response, 'Fabián')
        self.assertContains(response, 'Dannylux')

    def test_mosaic_slide_renders_dishes_and_song(self):
        mosaic = Slide.objects.create(
            order=5,
            slide_type=Slide.TYPE_MOSAIC,
            theme=Slide.THEME_WRAP_ICE,
            subtitle='Este año me demostraste cuánto te apasiona cocinar, compartimos platitos juntos y pude probar el talento que tiene mi bb titktita para la cocina',
            static_audio='audio/20191009 I Like Her.mp3',
        )
        SlideItem.objects.create(slide=mosaic, order=1, label='Platito 1', static_image='images/slide5_1.jpeg')
        response = self.client.get(reverse('wrapped:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'slide5_1.jpeg')
        self.assertContains(response, 'mosaic-grid')
        self.assertContains(response, 'I%20Like%20Her.mp3')

    def test_nachito_minigame_renders_characters_hats_and_suzuki_audio(self):
        nachito = Slide.objects.create(
            order=6,
            slide_type=Slide.TYPE_NACHITO,
            theme=Slide.THEME_WRAP_NACHITO,
            title='Cuida a Nachito',
            static_audio='audio/Suzuki.mp3',
            audio_volume=0.22,
        )
        SlideItem.objects.create(slide=nachito, order=1, label='Neutro', static_image='images/NachitoNeutro.png')
        SlideItem.objects.create(slide=nachito, order=2, label='Feliz', static_image='images/NachitoFeliz.png')
        response = self.client.get(reverse('wrapped:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'NachitoNeutro.png')
        self.assertContains(response, 'NachitoFeliz.png')
        self.assertContains(response, 'Suzuki.mp3')
        self.assertContains(response, 'data-audio-volume="0.22"')
        self.assertContains(response, 'data-hat="santa"')
        self.assertContains(response, 'data-hat="beanie"')
        self.assertContains(response, 'data-hat="chef"')

    def test_bakery_slide_renders_pastries_peek_and_beatles(self):
        bakery = Slide.objects.create(
            order=6,
            slide_type=Slide.TYPE_BAKERY,
            theme=Slide.THEME_WRAP_BAKERY,
            subtitle='Además, me llena de orgullo verte incursionando en repostería y lo feliz que te hace, y ni hablar de los pasteles preciosos que estás haciendo, la neta, la neta.',
            static_image='images/NachitoFeliz.png',
            static_audio='audio/The Beatles - Something.mp3',
        )
        SlideItem.objects.create(slide=bakery, order=1, label='Pastel 1', static_image='images/slide5.5_1.jpeg')
        response = self.client.get(reverse('wrapped:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'slide5.5_1.jpeg')
        self.assertContains(response, 'nachito-peek-full')
        self.assertContains(response, 'Abi, baja tantito')
        self.assertContains(response, 'Something.mp3')

    def test_cinema_slide_renders_top3_videos_and_fruto(self):
        cinema = Slide.objects.create(
            order=8,
            slide_type=Slide.TYPE_CINEMA,
            theme=Slide.THEME_WRAP_CINEMA,
            title='Top 3 mejores videos',
            static_audio='audio/Fruto - MILO J & BZRP (Video Oficial).mp3',
        )
        SlideItem.objects.create(slide=cinema, order=1, label='Top 1', static_image='images/slide7_video1.mp4')
        SlideItem.objects.create(slide=cinema, order=2, label='Top 2', static_image='images/slide7_video2.mp4')
        SlideItem.objects.create(
            slide=cinema,
            order=3,
            label='Top 3 (Doble nominado)',
            static_image='images/slide7_video3.1.mp4',
            display_value='images/slide7_video3.2.mp4',
        )
        response = self.client.get(reverse('wrapped:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Top 3 mejores videos')
        self.assertContains(response, 'slide7_video1.mp4')
        self.assertContains(response, 'slide7_video3.1.mp4')
        self.assertContains(response, 'slide7_video3.2.mp4')
        self.assertContains(response, '2 nominados')
        self.assertContains(response, 'cinema-loading')
        self.assertContains(response, 'Fruto')

    def test_scratch_letter_slide_renders_canvas_and_message(self):
        Slide.objects.create(
            order=9,
            slide_type=Slide.TYPE_SCRATCH_LETTER,
            theme=Slide.THEME_WRAP_LETTER,
            title='Para mi monita tikitita',
            subtitle='Rasca con tu dedo para descubrir el mensaje',
            body_text='Este año me hiciste muy feliz, amor.',
            static_audio='audio/Olivia Rodrigo - honeybee (Sub. Español + Lyrics).mp3',
            audio_start_seconds=5,
        )
        response = self.client.get(reverse('wrapped:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Para mi monita tikitita')
        self.assertContains(response, 'scratch-canvas')
        self.assertContains(response, 'Este año me hiciste muy feliz, amor.')
        self.assertContains(response, 'honeybee')
        self.assertContains(response, 'data-audio-start="5"')

    def test_gift_timer_locks_before_unlock_and_allows_preview(self):
        self.config.unlock_at = timezone.now() + timedelta(hours=2)
        self.config.save()

        # Incluso si tiene sesión staff abierta en el navegador, el timer se muestra
        user_model = get_user_model()
        staff = user_model.objects.create_user(
            username='admin_test',
            password='secret',
            is_staff=True,
        )
        self.client.force_login(staff)

        locked_resp = self.client.get(reverse('wrapped:home'))
        self.assertEqual(locked_resp.status_code, 200)
        self.assertContains(locked_resp, 'data-timer-locked="1"')
        self.assertContains(locked_resp, 'giftCountdownBox')
        self.assertContains(locked_resp, 'giftSecretBtn')
        self.assertContains(locked_resp, 'Un regalo especial mi bb tiktitia')
        self.assertContains(locked_resp, 'Espera hasta el 25 para abrirlo')

        preview_resp = self.client.get(reverse('wrapped:home') + '?preview=1')
        self.assertEqual(preview_resp.status_code, 200)
        self.assertContains(preview_resp, 'data-timer-locked="0"')

    def test_gift_secret_password_unlocks_timer_and_sync_uses_bolivia_tz(self):
        self.config.unlock_at = timezone.now() + timedelta(hours=2)
        self.config.save()

        bad_resp = self.client.post(
            reverse('wrapped:timer_unlock'),
            {'code': 'incorrecta'},
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(bad_resp.status_code, 403)
        self.assertContains(self.client.get(reverse('wrapped:home')), 'data-timer-locked="1"')

        ok_resp = self.client.post(
            reverse('wrapped:timer_unlock'),
            {'code': 'Pesuña'},
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(ok_resp.status_code, 200)
        self.assertJSONEqual(ok_resp.content, {'ok': True})
        self.assertContains(self.client.get(reverse('wrapped:home')), 'data-timer-locked="0"')

        call_command('sync_slides')
        synced_cfg = WrappedConfig.objects.get(id=1)
        expected_bolivia = datetime(2026, 12, 24, 23, 59, 0, tzinfo=ZoneInfo('America/La_Paz'))
        self.assertEqual(synced_cfg.unlock_at, expected_bolivia)

    def test_access_code_redirects_to_lock(self):
        self.config.access_code = '1402'
        self.config.save()

        response = self.client.get(reverse('wrapped:home'))
        self.assertRedirects(response, reverse('wrapped:lock'))

        post_resp = self.client.post(reverse('wrapped:lock'), {'code': '1402'})
        self.assertRedirects(post_resp, reverse('wrapped:home'))

        unlocked_resp = self.client.get(reverse('wrapped:home'))
        self.assertEqual(unlocked_resp.status_code, 200)

    def test_initial_audio_does_not_leak_from_later_slides(self):
        Slide.objects.create(
            order=2,
            slide_type=Slide.TYPE_GALLERY,
            static_audio='audio/Amor Mio.mp3',
        )
        response = self.client.get(reverse('wrapped:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'id="wrappedAudio"')
        self.assertNotContains(response, 'src="/static/audio/Amor%20Mio.mp3"')
