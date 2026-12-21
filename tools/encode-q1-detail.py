"""Encode render-q1-detail.cjs frames using Blender's bundled H.264 encoder.
blender -b --factory-startup -P tools/encode-q1-detail.py -- frames-dir output-dir [clip ...]
"""
import bpy, sys, os, json, glob
arguments = sys.argv[sys.argv.index('--') + 1:]
source, output = map(os.path.abspath, arguments[:2])
only = arguments[2:]
with open(os.path.join(source, 'manifest.json'), encoding='utf-8') as file:
    manifest = json.load(file)
os.makedirs(output, exist_ok=True)
for name, clip in manifest['clips'].items():
    if only and name not in only:
        continue
    directory = os.path.join(source, name)
    files = sorted(glob.glob(os.path.join(directory, 'f*.png')))
    assert len(files) == clip['frames'], (name, len(files), clip['frames'])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    render = scene.render
    render.resolution_x, render.resolution_y = clip['width'], clip['height']
    render.resolution_percentage, render.fps = 100, clip['fps']
    scene.frame_start, scene.frame_end = 1, len(files)
    scene.view_settings.view_transform, scene.view_settings.look = 'Standard', 'None'
    strip = scene.sequence_editor_create().strips.new_image(name, files[0], 1, 1)
    for file in files[1:]:
        strip.elements.append(os.path.basename(file))
    strip.frame_final_duration = len(files)
    render.image_settings.media_type = 'VIDEO'
    render.image_settings.file_format = 'FFMPEG'
    ffmpeg = render.ffmpeg
    ffmpeg.format, ffmpeg.codec = 'MPEG4', 'H264'
    ffmpeg.constant_rate_factor, ffmpeg.ffmpeg_preset = 'HIGH', 'GOOD'
    ffmpeg.gopsize, ffmpeg.audio_codec = 30, 'NONE'
    render.use_file_extension = False
    render.filepath = os.path.join(output, name + '.mp4')
    bpy.ops.render.render(animation=True)
    print('ENCODED', name, len(files), os.path.getsize(render.filepath), flush=True)
