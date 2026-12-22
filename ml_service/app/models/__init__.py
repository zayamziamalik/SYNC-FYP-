"""
ML Models Module

Contains:
- base_model.py: Groq API client for LLaMA 3.2
- predictor.py: Zero-shot inference logic
"""

from .base_model import LLaMAModel
from .predictor import ModelPredictor

__all__ = ['LLaMAModel', 'ModelPredictor']

