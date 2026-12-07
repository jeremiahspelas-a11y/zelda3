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
