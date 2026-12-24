from django.core.management.base import BaseCommand

from wrapped.models import Slide, WrappedConfig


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
                'kicker': 'NAVIDAD • EDICIÓN ESPECIAL',
                'title': 'Bienvenida Monita a PesuñitaWrapped 2026',
                'subtitle': 'Nuestro año en recuerdos, música y momentos juntos.',
                'static_image': 'images/PesuñaManos.jpeg',
                'static_audio': 'audio/The Smiths - There Is A Light That Never Goes Out (Official Audio).mp3',
                'is_published': True,
            },
        )

        self.stdout.write(self.style.SUCCESS('Slides de PesuñitaWrapped 2026 sincronizadas correctamente.'))
