# Decode the 52 zero-padded raw LZ4 clusters of the pinned EROFS extent.
# Input: unsigned decimal bytes from od. Output: hex for BusyBox xxd.
function nextByte() {
    if (pos > 4096) exit 1
    return src[pos++]
}
function extended(n, b) {
    if (n == 15) {
        do {
            b = nextByte()
            n += b
        } while (b == 255)
    }
    return n
}
function decode(    token, n, i, dist, size) {
    size = 0
    pos = 1
    while (pos <= 4096 && src[pos] == 0) pos++
    while (pos <= 4096) {
        token = nextByte()
        n = extended(int(token / 16))
        if (size + n > 65536) exit 1
        for (i = 0; i < n; i++) dst[++size] = nextByte()
        if (pos > 4096) break
        dist = nextByte()
        dist += 256 * nextByte()
        n = 4 + extended(token % 16)
        if (!dist || dist > size || size + n > 65536) exit 1
        for (i = 0; i < n; i++) {
            size++
            dst[size] = dst[size - dist]
        }
    }
    for (i = 1; i <= size; i++) {
        printf "%02x", dst[i]
        if (i % 32 == 0) print ""
    }
    print ""
}
{
    for (j = 1; j <= NF; j++) {
        src[++used] = $j + 0
        if (used == 4096) {
            decode()
            used = 0
            blocks++
        }
    }
}
END { if (used || blocks != 52) exit 1 }
