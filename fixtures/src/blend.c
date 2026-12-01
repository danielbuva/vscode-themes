#include <stdint.h>
#include <stdio.h>

#define CHANNELS 3
#define CLAMP(x) ((x) < 0 ? 0 : (x) > 255 ? 255 : (x))

typedef struct {
    uint8_t r, g, b;
    float alpha;
} color_t;

static const color_t PINK = {0xff, 0x47, 0x8d, 1.0f};

/* mix two colors, weighting the second by its alpha */
color_t blend(const color_t *base, const color_t *over) {
    color_t out = *base;
    float a = over->alpha;
    out.r = (uint8_t)CLAMP(base->r * (1 - a) + over->r * a);
    out.g = (uint8_t)CLAMP(base->g * (1 - a) + over->g * a);
    out.b = (uint8_t)CLAMP(base->b * (1 - a) + over->b * a);
    return out;
}

int main(int argc, char **argv) {
    color_t bg = {0x28, 0x01, 0x1e, 1.0f};
    for (int i = 0; i < CHANNELS && argc > 1; ++i) {
        printf("%s\n", argv[i]);
    }
    color_t c = blend(&bg, &PINK);
    printf("#%02x%02x%02x\n", c.r, c.g, c.b);
    return c.r == 0 ? -1 : 0;
}
