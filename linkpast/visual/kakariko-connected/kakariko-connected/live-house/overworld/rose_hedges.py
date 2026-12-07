"""Attribute fixed Rosehedge tile footprints to their original Map16 stamps."""

# Each family was checked against visible pink pixels (feature 6) and its
# original blocking half-tile. The raw map never promotes passing tiles.
ROSE_STAMPS = frozenset((
    0x4ab, 0x4ac, 0x4b0, 0x4b1, 0x4bb, 0x4bc,
    0x4f0, 0x4f1, 0x4f4, 0x4f5, 0x4f6, 0x4f7, 0x4f9, 0x4fc, 0x4fd,
    0x500, 0x501, 0x502, 0x503, 0x504,
))


def compile_rose_hedges(read, tiles, material):
    """Include dark outline cells which belong to a known rose sprite."""
    keys = []
    for screen in (27, 28, 35, 36):
        blocks = read(screen, blocks=True)
        ox, oz = (screen % 8) * 64, (screen // 8) * 64
        for j in range(64):
            for i in range(64):
                x, z = ox + i, oz + j
                if blocks[(j // 2) * 32 + i // 2] in ROSE_STAMPS and tiles[z, x] == 2:
                    assert material[z, x] in (0, 6), (screen, i, j, material[z, x])
                    keys.append(z * 512 + x)
    assert all(int(z) * 512 + int(x) in keys for z, x in zip(*(material == 6).nonzero()))
    return sorted(keys)
