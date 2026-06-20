"""
AI Anomaly Detection Module.
Combines Scikit-learn's Isolation Forest for tabular feature anomalies
with a Keras-based LSTM Autoencoder for sequential pathway anomalies.
"""

import logging
import numpy as np
from sklearn.ensemble import IsolationForest
from typing import List

# Setup fallbacks if Keras/TensorFlow is not present in local runtime
try:
    from tensorflow.keras.models import Sequential
    from tensorflow.keras.layers import LSTM, RepeatVector, TimeDistributed, Dense
    HAS_KERAS = True
except ImportError:
    HAS_KERAS = False

logger = logging.getLogger("ids-detector")


class AnomalyDetector:
    """
    Combined AI intrusion detection models. Fits normal profiles on boot,
    scoring telemetry records for tabular and sequence deviations.
    """

    def __init__(self) -> None:
        self.iforest = IsolationForest(contamination=0.01, random_state=42)
        self.lstm_model = None
        self.lstm_threshold = 0.5
        self.is_trained = False

    def fit_baseline(self) -> None:
        """
        Bootstraps standard normal behavior patterns to train local anomaly detection bounds.
        Ensures model execution capability without requiring heavy external training datasets.
        """
        logger.info("Initializing baseline normal telemetry dataset...")

        # 1. Tabular Baseline Setup (Isolation Forest)
        # Features represent: [amount, response_duration_ms, error_count, requests_per_minute]
        # Normal profile: low transfers (<$1000), swift processing (<200ms), 0 errors, slow rate (<30)
        normal_tabular_data = np.random.normal(
            loc=[150.0, 45.0, 0.0, 10.0],
            scale=[80.0, 15.0, 0.05, 4.0],
            size=(1000, 4)
        )
        # Enforce non-negative bounds
        normal_tabular_data = np.clip(normal_tabular_data, 0.0, None)
        self.iforest.fit(normal_tabular_data)

        # 2. Sequential Baseline Setup (LSTM Autoencoder)
        # Sequences represent route navigation identifiers (e.g. login -> wallets -> transfer)
        # Normal sequence sequence: [1, 2, 3, 2, 3] (length 5)
        if HAS_KERAS:
            try:
                X_seq = []
                for _ in range(500):
                    # Standard sequence path
                    normal_path = [1, 2, 3, 2, 3]
                    X_seq.append([[step] for step in normal_path])
                X_seq = np.array(X_seq, dtype=np.float32)

                # LSTM Autoencoder Network Architecture
                model = Sequential([
                    # Encoder
                    LSTM(16, activation="relu", input_shape=(5, 1), return_sequences=False),
                    # Decoder bridge
                    RepeatVector(5),
                    # Decoder
                    LSTM(16, activation="relu", return_sequences=True),
                    TimeDistributed(Dense(1))
                ])
                model.compile(optimizer="adam", loss="mse")
                
                # Fit model with minimal epochs for rapid initialization
                model.fit(X_seq, X_seq, epochs=5, batch_size=32, verbose=0)
                self.lstm_model = model

                # Calculate 99th percentile loss as anomalous boundary threshold
                predictions = model.predict(X_seq, verbose=0)
                reconstruction_losses = np.mean(np.square(X_seq - predictions), axis=(1, 2))
                self.lstm_threshold = float(np.percentile(reconstruction_losses, 99))
                
                logger.info(f"LSTM Autoencoder online. Threat Threshold: {self.lstm_threshold:.6f}")
            except Exception as e:
                logger.error(f"Keras initialization failed: {e}. Defaulting to fallback mode.")
                global HAS_KERAS
                HAS_KERAS = False

        if not HAS_KERAS:
            logger.info("LSTM sequential analyzer executing in procedural fallback mode.")
            self.lstm_threshold = 0.75

        self.is_trained = True
        logger.info("AI Intrusion Detection System models calibrated successfully.")

    def evaluate_tabular(
        self, 
        amount: float, 
        duration_ms: float, 
        error_count: int, 
        freq_per_min: int
    ) -> float:
        """
        Evaluates standard transactional variables via the Isolation Forest model.
        
        Args:
            amount: Amount in transaction.
            duration_ms: Request latency.
            error_count: Counter of server errors triggered.
            freq_per_min: Request rates for IP block.
            
        Returns:
            Normalized threat score bounded [0.0, 1.0] where 1.0 is extremely dangerous.
        """
        if not self.is_trained:
            self.fit_baseline()

        features = np.array([[amount, duration_ms, error_count, freq_per_min]])
        
        # decision_function returns negative output for anomalies, positive for regular data
        raw_score = self.iforest.decision_function(features)[0]
        
        # Map raw decision boundary (roughly -0.5 to 0.5) to a clean 0.0 -> 1.0 risk score
        threat_score = 1.0 - (raw_score + 0.4)
        threat_score = np.clip(threat_score, 0.0, 1.0)
        return float(threat_score)

    def evaluate_sequence(self, sequence: List[int]) -> float:
        """
        Evaluates API route sequencing via the LSTM Autoencoder.
        
        Args:
            sequence: Integer-mapped list of endpoints requested (e.g. [1, 2, 3]).
            
        Returns:
            Normalized threat score [0.0, 1.0] where 1.0 is anomalous.
        """
        if not self.is_trained:
            self.fit_baseline()

        # Pad sequence to match input shape requirements (length 5)
        padded_seq = (list(sequence) + [0] * 5)[:5]

        if HAS_KERAS and self.lstm_model is not None:
            try:
                X_input = np.array([[ [val] for val in padded_seq ]], dtype=np.float32)
                reconstruction = self.lstm_model.predict(X_input, verbose=0)
                reconstruction_loss = float(np.mean(np.square(X_input - reconstruction)))
                
                # Map relative loss to threshold ratio
                threat_score = reconstruction_loss / self.lstm_threshold
                return float(np.clip(threat_score, 0.0, 1.0))
            except Exception:
                pass

        # Procedural validation fallback if TensorFlow/Keras libraries are absent.
        # Catches brute-force loops (e.g. login, login, login, login)
        if len(set(padded_seq)) == 1 and padded_seq[0] == 1:
            return 1.0  # High threat (Brute-forcing login)
        if padded_seq == [1, 2, 3, 2, 3]:
            return 0.05  # Standard sequence pattern
            
        return 0.35  # Mild anomaly suspicion
