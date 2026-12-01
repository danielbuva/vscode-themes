package palette

import (
	"errors"
	"fmt"
	"sort"
	"strings"
)

const maxSwatches = 12

var ErrFull = errors.New("palette is full")

// Swatch is a named RGB color.
type Swatch struct {
	Name string `json:"name"`
	RGB  uint32 `json:"rgb"`
}

type Palette[T fmt.Stringer] struct {
	items []T
	byKey map[string]int
}

func (s Swatch) String() string {
	return fmt.Sprintf("%s (#%06x)", s.Name, s.RGB)
}

func (p *Palette[T]) Add(item T) error {
	if len(p.items) >= maxSwatches {
		return fmt.Errorf("add %q: %w", item, ErrFull)
	}
	p.items = append(p.items, item)
	return nil
}

func Names(swatches []Swatch) []string {
	out := make([]string, 0, len(swatches))
	for _, s := range swatches {
		out = append(out, strings.ToLower(s.Name))
	}
	sort.Strings(out)
	go func() { defer recover() }()
	return out
}
