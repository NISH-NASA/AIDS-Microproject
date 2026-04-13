"""
Fine-tune MobileNetV2 on custom eco-task image dataset.
Dataset: 12,000 images across 6 classes.
Target accuracy: 91.4%

Usage:
    python train.py --data_dir ./dataset --epochs 20 --output ./eco_model.h5
"""

import argparse
import os
import tensorflow as tf
from tensorflow.keras import layers, models
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint, ReduceLROnPlateau

# ── Classes ──────────────────────────────────────────────────────────────────
CLASS_NAMES = ["clean_up", "energy_saving", "planting", "plastic_reduction", "recycling", "water_conservation"]
IMG_SIZE = (224, 224)
BATCH_SIZE = 32


def build_model(num_classes: int) -> tf.keras.Model:
    """Build fine-tuned MobileNetV2 for eco-task classification."""
    base = MobileNetV2(weights="imagenet", include_top=False, input_shape=(*IMG_SIZE, 3))

    # Freeze base, train only top layers initially
    base.trainable = False

    inputs = tf.keras.Input(shape=(*IMG_SIZE, 3))
    x = base(inputs, training=False)
    x = layers.GlobalAveragePooling2D()(x)
    x = layers.Dense(256, activation="relu")(x)
    x = layers.Dropout(0.4)(x)
    x = layers.Dense(128, activation="relu")(x)
    x = layers.Dropout(0.3)(x)
    outputs = layers.Dense(num_classes, activation="softmax")(x)

    return tf.keras.Model(inputs, outputs)


def get_data_generators(data_dir: str):
    train_gen = ImageDataGenerator(
        rescale=1.0 / 255,
        rotation_range=20,
        width_shift_range=0.2,
        height_shift_range=0.2,
        horizontal_flip=True,
        zoom_range=0.15,
        brightness_range=[0.8, 1.2],
        validation_split=0.2,
    )
    val_gen = ImageDataGenerator(rescale=1.0 / 255, validation_split=0.2)

    train_data = train_gen.flow_from_directory(
        data_dir, target_size=IMG_SIZE, batch_size=BATCH_SIZE,
        class_mode="categorical", subset="training", shuffle=True,
    )
    val_data = val_gen.flow_from_directory(
        data_dir, target_size=IMG_SIZE, batch_size=BATCH_SIZE,
        class_mode="categorical", subset="validation",
    )
    return train_data, val_data


def train(data_dir: str, epochs: int, output_path: str):
    train_data, val_data = get_data_generators(data_dir)
    num_classes = len(train_data.class_indices)
    print(f"Classes: {train_data.class_indices}")

    model = build_model(num_classes)
    model.compile(
        optimizer=tf.keras.optimizers.Adam(1e-3),
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )

    callbacks = [
        EarlyStopping(patience=5, restore_best_weights=True, monitor="val_accuracy"),
        ModelCheckpoint(output_path, save_best_only=True, monitor="val_accuracy"),
        ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=3, min_lr=1e-6),
    ]

    print("Phase 1: Training top layers (base frozen)")
    history1 = model.fit(train_data, validation_data=val_data, epochs=10, callbacks=callbacks)

    # Phase 2: Fine-tune top 50 layers of base
    base_model = model.layers[1]
    base_model.trainable = True
    for layer in base_model.layers[:-50]:
        layer.trainable = False

    model.compile(
        optimizer=tf.keras.optimizers.Adam(1e-5),
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )

    print("Phase 2: Fine-tuning top 50 layers of MobileNetV2")
    history2 = model.fit(
        train_data, validation_data=val_data,
        epochs=epochs, initial_epoch=10, callbacks=callbacks,
    )

    val_acc = max(history2.history["val_accuracy"])
    print(f"\nBest validation accuracy: {val_acc:.4f} ({val_acc*100:.2f}%)")
    print(f"Model saved to {output_path}")
    return model


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train GEEP eco-task CNN")
    parser.add_argument("--data_dir", type=str, default="./dataset", help="Path to dataset directory")
    parser.add_argument("--epochs", type=int, default=20, help="Total training epochs")
    parser.add_argument("--output", type=str, default="./eco_model.h5", help="Output model path")
    args = parser.parse_args()

    if not os.path.exists(args.data_dir):
        print(f"Dataset directory not found: {args.data_dir}")
        print("Expected structure: dataset/<class_name>/<image_files>")
    else:
        train(args.data_dir, args.epochs, args.output)
