from datetime import datetime
from zoneinfo import ZoneInfo

from django.core.management.base import BaseCommand
from django.utils import timezone

from wrapped.models import Slide, SlideItem, WrappedConfig


class Command(BaseCommand):
    help = 'Sincroniza la configuración y las slides personalizadas de PesuñitaWrapped 2026.'

    def handle(self, *args, **options):
        config, _ = WrappedConfig.objects.get_or_create(id=1)
        config.title = 'PesuñitaWrapped 2026'
        config.recipient_name = 'Monita'
        config.year_label = '2026'
        config.unlock_at = timezone.make_aware(
            datetime(2026, 12, 24, 23, 59, 0),
            ZoneInfo('America/Santiago'),
        )
        config.is_active = True
        config.save()

        Slide.objects.update_or_create(
            order=1,
            defaults={
                'slide_type': Slide.TYPE_COVER,
                'theme': Slide.THEME_WRAP_AURORA,
                'kicker': '',
                'title': 'Bienvenida Monita a PesuñitaWrapped 2026',
                'subtitle': 'Mi regalo especial para mi niña, a pesar de la distancia',
                'static_image': 'images/PesuñaManos.jpeg',
                'static_audio': 'audio/The Smiths - There Is A Light That Never Goes Out (Official Audio).mp3',
                'is_published': True,
            },
        )

        slide2, _ = Slide.objects.update_or_create(
            order=2,
            defaults={
                'slide_type': Slide.TYPE_GALLERY,
                'theme': Slide.THEME_WRAP_OP,
                'kicker': '',
                'title': '',
                'subtitle': (
                    'Para mi niña hermosa, como regalo te presento nuestro '
                    'PesuñitaWrapped 2026, con todos nuestros momentos juntitos del año.'
                ),
                'static_image': '',
                'static_audio': 'audio/Amor Mio.mp3',
                'is_published': True,
            },
        )
        slide2.items.all().delete()
        SlideItem.objects.bulk_create([
            SlideItem(
                slide=slide2,
                order=idx,
                label=f'Momento {idx}',
                static_image=f'images/slide2-{idx}.jpeg',
            )
            for idx in range(1, 7)
        ])

        slide3, _ = Slide.objects.update_or_create(
            order=3,
            defaults={
                'slide_type': Slide.TYPE_CAROUSEL,
                'theme': Slide.THEME_WRAP_CREAM,
                'kicker': '',
                'title': '',
                'subtitle': (
                    'Me regalaste un año hermoso juntitos, lleno de recuerdos, '
                    'risas, comidas y emociones que no olvidaré nunca'
                ),
                'static_image': '',
                'static_audio': 'audio/Daniel, Me Estás Matando - Es Verdad (Video Oficial).mp3',
                'audio_start_seconds': 3,
                'is_published': True,
            },
        )
        slide3.items.all().delete()
        SlideItem.objects.bulk_create([
            SlideItem(
                slide=slide3,
                order=idx,
                label=f'Recuerdo {idx}',
                static_image=f'images/slide3_{idx}.jpeg',
            )
            for idx in range(1, 8)
        ])

        slide4, _ = Slide.objects.update_or_create(
            order=4,
            defaults={
                'slide_type': Slide.TYPE_SOULMATE,
                'theme': Slide.THEME_WRAP_SOULMATE,
                'kicker': '',
                'title': '100% de coincidencia de pesuñita',
                'subtitle': '',
                'static_image': '',
                'static_audio': 'audio/Dannylux - Nuestra Felicidad [Official Audio Visualizer].mp3',
                'is_published': True,
            },
        )
        slide4.items.all().delete()
        SlideItem.objects.bulk_create([
            SlideItem(slide=slide4, order=1, label='Génesis', static_image='images/slide4_alma1.jpeg'),
            SlideItem(slide=slide4, order=2, label='Fabián', static_image='images/slide4_alma2.jpeg'),
            SlideItem(slide=slide4, order=3, emoji='', label='Nombre', display_value='Génesis | Fabián'),
            SlideItem(slide=slide4, order=4, emoji='', label='Signo', display_value='Tauro ♉ | Libra ♎'),
            SlideItem(slide=slide4, order=5, emoji='', label='Edad', display_value='19 años | 20 años'),
            SlideItem(slide=slide4, order=6, emoji='', label='Olor a pesuñita', display_value='100% | 100%'),
        ])

        slide5, _ = Slide.objects.update_or_create(
            order=5,
            defaults={
                'slide_type': Slide.TYPE_MOSAIC,
                'theme': Slide.THEME_WRAP_ICE,
                'kicker': '',
                'title': '',
                'subtitle': (
                    'Este año me demostraste cuánto te apasiona cocinar, '
                    'compartimos platitos juntos y pude probar el talento '
                    'que tiene mi bb titktita para la cocina'
                ),
                'static_image': '',
                'static_audio': 'audio/20191009 I Like Her.mp3',
                'audio_start_seconds': 0,
                'is_published': True,
            },
        )
        slide5.items.all().delete()
        SlideItem.objects.bulk_create([
            SlideItem(
                slide=slide5,
                order=idx,
                label=f'Platito {idx}',
                static_image=f'images/slide5_{idx}.jpeg',
            )
            for idx in range(1, 10)
        ])

        slide5_5, _ = Slide.objects.update_or_create(
            order=6,
            defaults={
                'slide_type': Slide.TYPE_BAKERY,
                'theme': Slide.THEME_WRAP_BAKERY,
                'kicker': '',
                'title': '',
                'subtitle': (
                    'Además, me llena de orgullo verte incursionando en repostería y lo feliz '
                    'que te hace, y ni hablar de los pasteles preciosos que estás haciendo, la neta, la neta.'
                ),
                'static_image': 'images/NachitoFeliz.png',
                'static_audio': 'audio/The Beatles - Something.mp3',
                'audio_start_seconds': 0,
                'audio_volume': 0.5,
                'is_published': True,
            },
        )
        slide5_5.items.all().delete()
        SlideItem.objects.bulk_create([
            SlideItem(
                slide=slide5_5,
                order=idx,
                label=f'Pastel {idx}',
                static_image=f'images/slide5.5_{idx}.jpeg',
            )
            for idx in range(1, 4)
        ])

        slide6, _ = Slide.objects.update_or_create(
            order=7,
            defaults={
                'slide_type': Slide.TYPE_NACHITO,
                'theme': Slide.THEME_WRAP_NACHITO,
                'kicker': '',
                'title': 'Cuida a Nachito',
                'subtitle': 'Hazle cariñito con tu dedo o arrastra un gorrito',
                'static_image': '',
                'static_audio': 'audio/Suzuki.mp3',
                'audio_start_seconds': 0,
                'audio_volume': 0.22,
                'is_published': True,
            },
        )
        slide6.items.all().delete()
        SlideItem.objects.bulk_create([
            SlideItem(slide=slide6, order=1, label='Neutro', static_image='images/NachitoNeutro.png'),
            SlideItem(slide=slide6, order=2, label='Feliz', static_image='images/NachitoFeliz.png'),
        ])

        slide7, _ = Slide.objects.update_or_create(
            order=8,
            defaults={
                'slide_type': Slide.TYPE_CINEMA,
                'theme': Slide.THEME_WRAP_CINEMA,
                'kicker': '',
                'title': 'Top 3 mejores videos',
                'subtitle': 'Toca cualquier escena para verla con su audio',
                'static_image': '',
                'static_audio': 'audio/Fruto - MILO J & BZRP (Video Oficial).mp3',
                'audio_start_seconds': 0,
                'audio_volume': 0.45,
                'is_published': True,
            },
        )
        slide7.items.all().delete()
        SlideItem.objects.bulk_create([
            SlideItem(slide=slide7, order=1, label='Top 1', static_image='images/slide7_video1.mp4'),
            SlideItem(slide=slide7, order=2, label='Top 2', static_image='images/slide7_video2.mp4'),
            SlideItem(
                slide=slide7,
                order=3,
                label='Top 3 (Doble nominado)',
                static_image='images/slide7_video3.1.mp4',
                display_value='images/slide7_video3.2.mp4',
            ),
        ])

        Slide.objects.update_or_create(
            order=9,
            defaults={
                'slide_type': Slide.TYPE_SCRATCH_LETTER,
                'theme': Slide.THEME_WRAP_LETTER,
                'kicker': '',
                'title': 'Para mi monita tikitita',
                'subtitle': 'Rasca con tu dedo para descubrir el mensaje',
                'body_text': (
                    'Este año me hiciste muy feliz, amor. Pude volver a conocerte, ver lo que te apasiona, '
                    'tus miedos, lo valiente que eres al aceptar desafíos y cambios, y lo tenaz que eres '
                    'enfrentando tus luchas.\n\n'
                    'El año que viene es incierto y traerá cambios, pero de lo que sí estoy seguro es que, '
                    'sea lo que sea que nos espere, quiero seguir acompañándote, estar a tu lado viéndote '
                    'crecer como persona y apoyarte en cada batalla. Me haces extremadamente feliz, monita, '
                    'y quiero hacerte igual de feliz. Te amo tantito, ¿sí?'
                ),
                'static_image': '',
                'static_audio': 'audio/Olivia Rodrigo - honeybee (Sub. Español + Lyrics).mp3',
                'audio_start_seconds': 5,
                'audio_volume': 0.42,
                'is_published': True,
            },
        )

        self.stdout.write(self.style.SUCCESS('Slides de PesuñitaWrapped 2026 sincronizadas correctamente.'))
