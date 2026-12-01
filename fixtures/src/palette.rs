use std::collections::HashMap;
use std::fmt;

/// A color with a name, stored as packed RGB.
#[derive(Debug, Clone, PartialEq)]
pub struct Swatch<'a> {
    pub name: &'a str,
    rgb: u32,
}

pub trait Mix {
    fn mix(&self, other: &Self, t: f32) -> Self;
}

impl<'a> Swatch<'a> {
    pub const PINK: Swatch<'static> = Swatch { name: "pink", rgb: 0xff478d };

    pub fn new(name: &'a str, rgb: u32) -> Option<Self> {
        (rgb <= 0xffffff).then_some(Self { name, rgb })
    }
}

impl fmt::Display for Swatch<'_> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} (#{:06x})", self.name, self.rgb)
    }
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let mut seen: HashMap<&str, usize> = HashMap::new();
    for word in "pink lavender pink".split_whitespace() {
        *seen.entry(word).or_insert(0) += 1;
    }
    let lavender = Swatch::new("lavender", 0xa95eff).ok_or("out of range")?;
    println!("{lavender} {:?} {}", seen, Swatch::PINK);
    Ok(())
}
