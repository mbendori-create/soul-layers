#!/bin/bash
# join.sh <frames dir> <out.mp4> [frames]: the pictures become a film that phones, WhatsApp and Instagram play
ffmpeg -y -v error -framerate 24 -i "$1/%04d.jpg" ${3:+-frames:v $3} -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset medium -crf 19 -maxrate 14M -bufsize 28M -profile:v high -level 4.2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "$2"
ffprobe -v error -show_entries stream=width,height,nb_frames,duration,codec_name,pix_fmt -show_entries format=size -of default=nw=1 "$2" | tr '\n' ' '; echo
