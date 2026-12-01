#include <algorithm>
#include <string>
#include <vector>

namespace cute {

template <typename T>
concept Paintable = requires(T t) { t.paint(); };

class Canvas final {
public:
    explicit Canvas(std::size_t width, std::size_t height)
        : width_{width}, height_{height}, pixels_(width * height, 0u) {}

    [[nodiscard]] auto size() const noexcept -> std::size_t { return pixels_.size(); }

    template <Paintable P>
    void draw(const P& shape, std::uint32_t color = 0xff478dU) {
        auto it = std::find_if(pixels_.begin(), pixels_.end(),
                               [&](auto px) { return px == 0u; });
        if (it != pixels_.end()) *it = color;
        shape.paint();
    }

    virtual ~Canvas() = default;

private:
    std::size_t width_, height_;
    std::vector<std::uint32_t> pixels_;
    static constexpr double kGamma = 2.2;
};

}  // namespace cute

int main() {
    cute::Canvas canvas{640, 480};
    std::string name = "canvas";
    return static_cast<int>(canvas.size() > 0 && !name.empty());
}
