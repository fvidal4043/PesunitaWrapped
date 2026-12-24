from django.core.management.base import BaseCommand

from wrapped.models import Slide, WrappedConfig


class Command(BaseCommand):
    help = 'Sincroniza la configuración y las slides personalizadas de Pesuñita Wrapped.'

    def handle(self, *args, **options):
        config, _ = WrappedConfig.objects.get_or_create(id=1)
        config.title = 'Pesuñita Wrapped'
        config.recipient_name = 'Genesis'
        config.year_label = '2026'
        config.is_active = True
        config.save()

        Slide.objects.update_or_create(
            order=1,
            defaults={
                'slide_type': Slide.TYPE_COVER,
                'theme': Slide.THEME_SUNSET,
                'kicker': 'EDICIÓN ESPECIAL DE NAVIDAD ✨',
                'title': 'Bienvenido Genesis a tu Pesuñita Wrapped',
                'subtitle': 'Un recorrido hecho con amor por nuestros mejores momentos del año.',
                'is_published': True,
            },
        )

        self.stdout.write(self.style.SUCCESS('Slides de Pesuñita Wrapped sincronizadas correctamente.'))
