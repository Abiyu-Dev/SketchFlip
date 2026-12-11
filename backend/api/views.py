from rest_framework import serializers
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .providers import ask, ollama_models, ProviderError

class GenerateSerializer(serializers.Serializer):
    provider = serializers.ChoiceField(["gemini", "openai", "anthropic", "ollama"])
    api_key = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    model = serializers.CharField(max_length=120)
    base_url = serializers.CharField(required=False, allow_blank=True, default="")
    system = serializers.CharField(max_length=10000)
    prompt = serializers.CharField(max_length=100000)

    def validate(self, d):
        if d["provider"] != "ollama" and not d["api_key"]:
            raise serializers.ValidationError({"api_key": "An API key is required for this provider."})
        return d

@api_view(["POST"])
def generate(request):
    s = GenerateSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    d = s.validated_data
    try:
        return Response({"text": ask(d["provider"], d["api_key"], d["model"],
                                     d["base_url"], d["system"], d["prompt"])})
    except ProviderError as e:
        return Response({"error": str(e)}, status=e.status)

@api_view(["GET"])
def models(request):
    """Lists models installed in the user's local Ollama."""
    try:
        return Response({"models": ollama_models(request.query_params.get("base_url", ""))})
    except ProviderError as e:
        return Response({"error": str(e)}, status=e.status)
