from django.urls import path
from api.views import generate, models
urlpatterns = [path("api/generate/", generate), path("api/ollama/models/", models)]
