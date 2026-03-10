"""
Ollama provider implementation.
For local/free models running on Ollama.
"""

import time
from typing import Dict, Any, List
from openai import AsyncOpenAI
from app.services.ai.providers.base import BaseProvider


class OllamaProvider(BaseProvider):
    """Wrapper for Ollama API (uses OpenAI SDK with Ollama endpoint)."""

    def __init__(self, model_config):
        super().__init__(model_config)
        # Ollama typically runs on localhost:11434
        # But can be configured via api_key field (e.g., "http://192.168.1.100:11434")
        endpoint = (model_config.api_key or "http://localhost:11434/v1").strip()
        if not endpoint.startswith("http"):
            endpoint = f"http://{endpoint}"
        if not endpoint.endswith("/v1"):
            endpoint = f"{endpoint}/v1"

        self.client = AsyncOpenAI(
            api_key="ollama",  # Ollama doesn't require API key
            base_url=endpoint,
        )

    async def chat(self, messages: List[Dict[str, str]], temperature: float, max_tokens: int) -> str:
        """Call Ollama API and return text response."""

        try:
            response = await self.client.chat.completions.create(
                model=self.model_config.model_id,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
                timeout=self.model_config.timeout_seconds,
            )
            return response.choices[0].message.content

        except Exception as e:
            if "timeout" in str(e).lower():
                raise TimeoutError(f"Ollama timeout: {str(e)}")
            if "connection" in str(e).lower() or "refused" in str(e).lower():
                raise APIError(
                    f"Ollama connection failed. Make sure Ollama is running at the configured endpoint: {str(e)}"
                )
            raise APIError(f"Ollama error: {str(e)}")

    async def test_connection(self) -> Dict[str, Any]:
        """Test Ollama API connectivity."""
        start = time.time()
        try:
            response = await self.client.chat.completions.create(
                model=self.model_config.model_id,
                messages=[{"role": "user", "content": "Say 'ok' in one word."}],
                max_tokens=100,
                timeout=5,
            )
            latency_ms = int((time.time() - start) * 1000)
            return {"status": "success", "latency_ms": latency_ms}

        except Exception as e:
            latency_ms = int((time.time() - start) * 1000)
            return {
                "status": "failed",
                "latency_ms": latency_ms,
                "error": f"Ollama not accessible. Ensure it's running at configured endpoint. {str(e)}",
            }


class APIError(Exception):
    """Generic API error."""
    pass
