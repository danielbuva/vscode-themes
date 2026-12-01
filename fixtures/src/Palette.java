package dev.dani.themes;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** A small, ordered palette of colors. */
public final class Palette<T extends Palette.Swatch> {
    public record Swatch(String name, int rgb) {
        public Swatch {
            if (rgb < 0 || rgb > 0xFFFFFF) throw new IllegalArgumentException("bad rgb: " + rgb);
        }
    }

    private static final int LIMIT = 12;
    private final List<T> swatches = new ArrayList<>();

    @SafeVarargs
    public Palette(T... initial) {
        for (T s : initial) add(s);
    }

    public Palette<T> add(T swatch) {
        if (swatches.size() >= LIMIT) {
            return this;
        }
        swatches.add(swatch);
        return this;
    }

    @Override
    public String toString() {
        return "Palette[" + swatches.size() + "]";
    }

    public Optional<T> find(String name) {
        return swatches.stream().filter(s -> s.name().equals(name)).findFirst();
    }
}
