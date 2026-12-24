from django.core.management.base import BaseCommand

from wrapped.models import Slide, SlideItem, WrappedConfig


class Command(BaseCommand):
    help = 'Sincroniza la configuración y las slides personalizadas de PesuñitaWrapped 2026.'

    def handle(self, *args, **options):
        config, _ = WrappedConfig.objects.get_or_create(id=1)
        config.title = 'PesuñitaWrapped 2026'
        config.recipient_name = 'Monita'
        config.year_label = '2026'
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
                'kicker': 'TU MATCH MUSICAL • 100%',
                'title': 'Esta es tu alma gemela',
                'subtitle': 'Alguien que escucha tus mismas canciones y siente exactamente igual que tú.',
                'static_image': '',
                'static_audio': '',
                'is_published': True,
            },
        )
        slide4.items.all().delete()
        SlideItem.objects.bulk_create([
            SlideItem(slide=slide4, order=1, label='Monita', static_image='images/slide4_alma1.jpeg'),
            SlideItem(slide=slide4, order=2, label='Tu Novio', static_image='images/slide4_alma2.jpeg'),
            SlideItem(slide=slide4, order=3, emoji='👤', label='Persona', display_value='Tu Novio'),
            SlideItem(slide=slide4, order=4, emoji='♈', label='Signo', display_value='Por confirmar'),
            SlideItem(slide=slide4, order=5, emoji='🎂', label='Edad', display_value='Por confirmar'),
            SlideItem(slide=slide4, order=6, emoji='📍', label='Vive en', display_value='Por confirmar'),
            SlideItem(slide=slide4, order=7, emoji='🎧', label='En común', display_value='The Smiths y boleros'),
        ])

        self.stdout.write(self.style.SUCCESS('Slides de PesuñitaWrapped 2026 sincronizadas correctamente.'))
