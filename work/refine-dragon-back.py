from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps
import numpy as np

ROOT = Path(__file__).resolve().parent
SOURCE = Path('/var/folders/kc/x9zzrwps5dx7nkzbs882_l3r0000gn/T/codex-clipboard-05807f25-a333-42df-bb12-a4a485a96ca9.png')
photo = Image.open(SOURCE).convert('RGB').crop((0, 229, 1320, 2745))
mask = Image.open(ROOT / 'dragon-back-person-mask.png').convert('L')
# Refine the edges of the existing subject mask only; never alter tattoo pixels.
mask = mask.point(lambda value: max(0, min(255, round((value - 24) * 255 / 216))))
scale = photo.width / 1074

def bezier_path(start, segments):
    points = [start]
    p0 = np.array(start, dtype=float)
    for c1, c2, end in segments:
        p1, p2, p3 = [np.array(p, dtype=float) for p in (c1, c2, end)]
        for t in np.linspace(0, 1, 48)[1:]:
            point = (1-t)**3*p0 + 3*(1-t)**2*t*p1 + 3*(1-t)*t*t*p2 + t**3*p3
            points.append(tuple(point))
        p0 = p3
    return points

left = bezier_path((143, 380), [
    ((166, 417), (220, 450), (244, 476)),
    ((248, 496), (245, 537), (217, 561)),
    ((204, 562), (192, 568), (194, 578)),
    ((197, 589), (215, 598), (225, 604)),
    ((228, 620), (209, 640), (197, 647)),
    ((159, 664), (117, 684), (99, 724)),
    ((82, 764), (101, 818), (120, 866)),
    ((158, 974), (186, 1090), (208, 1167)),
    ((227, 1234), (249, 1273), (251, 1291)),
    ((198, 1322), (106, 1331), (67, 1383)),
    ((31, 1418), (12, 1474), (0, 1520)),
])
right = bezier_path((965, 671), [
    ((973, 726), (954, 824), (946, 890)),
    ((936, 979), (910, 1088), (879, 1193)),
    ((854, 1276), (814, 1358), (770, 1439)),
    ((728, 1513), (687, 1582), (672, 1640)),
    ((654, 1706), (662, 1762), (649, 1818)),
    ((641, 1850), (643, 1901), (634, 1947)),
    ((621, 1992), (556, 2024), (477, 2048)),
])
keep = Image.new('L', photo.size, 255)
draw = ImageDraw.Draw(keep)
for outline in [[(0,380), *left, (0,2048)], [*right, (1074,2048), (1074,671)]]:
    draw.polygon([(round(x*scale), round(y*scale)) for x,y in outline], fill=0)
# The blue cloth has a cooler hue than the skin. Use that distinction only
# within the narrow traced boundary; keep every pixel inside the silhouette,
# including the dark tattoo, rather than applying a colour key to the subject.
pixels = np.asarray(photo, dtype=np.int16)
warm = (pixels[:,:,0] - pixels[:,:,2] > 14) & (pixels[:,:,0] - pixels[:,:,1] > 6)
traced = np.asarray(keep) > 128
left_edge, right_edge = {}, {}
for y in range(round(650*scale), round(1840*scale)):
    xs = np.flatnonzero(warm[y] & traced[y])
    if len(xs) > 50:
        left_edge[y] = int(xs[0])
        right_edge[y] = int(xs[-1])
for y in right_edge:
    neighbors = range(max(min(right_edge),y-4), min(max(right_edge),y+4)+1)
    right_limit = round(np.median([right_edge[row] for row in neighbors if row in right_edge])) + 1
    draw.line((right_limit+1, y, photo.width, y), fill=0)
    if y < round(1450*scale):
        left_limit = round(np.median([left_edge[row] for row in neighbors if row in left_edge])) - 1
        draw.line((0, y, left_limit-1, y), fill=0)
keep = keep.filter(ImageFilter.GaussianBlur(.65))
mask = Image.fromarray(np.minimum(np.array(mask), np.array(keep)).astype('uint8'))
white = Image.new('RGB', photo.size, 'white')
output = Image.composite(photo, white, mask)
# Frame the portfolio image just below the complete dragon, excluding the
# unnecessary lower edge of the screenshot photograph.
output = output.crop((0, 0, photo.width, round(1830*scale)))
output.save(ROOT / 'dragon-back-white-refined.png')
ImageOps.grayscale(output).save(ROOT / 'dragon-back-white-refined-mono.png')
mask.save(ROOT / 'dragon-back-final-mask.png')
print(f'Saved refined cutout: {output.width} × {output.height}')
