from django.test import TestCase
from django.urls import reverse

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
        self.assertContains(response, 'Mi regalo especial para mi niña, a pesar de la distancia')
        self.assertNotContains(response, 'EDICIÓN ESPECIAL')
        self.assertContains(response, 'id="wrappedAudio"')
        self.assertContains(response, 'id="giftOverlay"')
        self.assertContains(response, 'Para: Monita. De: Tu Novio')
        self.assertNotContains(response, 'giftProgressFill')

    def test_access_code_redirects_to_lock(self):
        self.config.access_code = '1402'
        self.config.save()

        response = self.client.get(reverse('wrapped:home'))
        self.assertRedirects(response, reverse('wrapped:lock'))

        post_resp = self.client.post(reverse('wrapped:lock'), {'code': '1402'})
        self.assertRedirects(post_resp, reverse('wrapped:home'))

        unlocked_resp = self.client.get(reverse('wrapped:home'))
        self.assertEqual(unlocked_resp.status_code, 200)
