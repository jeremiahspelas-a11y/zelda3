"""Register Castle East Orangecaps without consuming adjoining mint paving."""

def compile_orange_caps(read, tiles, material):
    screen, ox, oz = 28, 256, 192
    blocks = read(screen, blocks=True)
    groups = []
    # Both castle Map16 composites are half occupied: one stem/flower
    # column and one paving column. Never hide the paving half.
    for j in range(32):
        for i in range(32):
            stamp = blocks[j*32+i]
            if stamp not in (0x4fa, 0x4fb):
                continue
            x, z = ox+2*i, oz+2*j
            occupied = 0 if stamp == 0x4fa else 1
            cells = []
            for w in (0, 1):
                assert tiles[z+w,x+occupied] == 2
                assert material[z+w,x+occupied] == 0, (i,j,w)
                assert tiles[z+w,x+1-occupied] == 0
                assert material[z+w,x+1-occupied] == 4
                cells.append((z+w)*512+x+occupied)
            groups.append(cells)
    assert len(groups) == 4
    return groups


def compile_orange_shape(art, groups):
    """Trace the visible gold mass relative to its blocking half-tile."""
    colors = {(206, 132, 57), (239, 173, 74), (255, 214, 214)}
    profiles = []
    for a, _ in groups:
        x, z = a % 512 * 8 + 4, a // 512 * 8
        # The east and west graphics are mirrored beside the pavement.
        direction = -1 if x < 2192 else 1
        rows = []
        for j in (1, 2, 4, 6, 8, 10, 12, 13, 14, 15, 16):
            stops = sorted(direction*(i-x+.5) for i in range(x-12,x+12)
                           if tuple(art[z+j,i]) in colors)
            assert stops, (x,z,j)
            rows.append([j,(stops[0]+stops[-1])/2,
                          (stops[-1]-stops[0]+1)/2])
        profiles.append(rows)
    assert all(r == profiles[0] for r in profiles)
    assert [6,4,7] in profiles[0]  # 14 px wide, centered 4 px outward.
    return profiles[0]
