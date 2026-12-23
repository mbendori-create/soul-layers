# Making a figure look better without changing it

Lessons on light. Same shape, same place, same colours; better light.

- Do light in linear values and end with a tone curve that keeps the hue. Clipping each channel by itself turns warm light yellow and cold light white.
- Keep the fill light low. Depth comes from shadow; a strong fill flattens the face.
- Soft shadow by marching through a distance field: wider with distance, and tinted slightly warm on skin.
- Light through skin counts only on surfaces that face away from the light. Otherwise a red band appears along every edge of shade.
- Openness (ambient occlusion) from a few cones, and multiply gloss and sheen by it. Otherwise lips and nostrils get grey patches.
- After the first hit of a ray, step a few times more to the exact surface. Shading takes its normal from there, and small errors look like dirt.
- Edges: keep the previous distance along the ray, so that a ray that only passes an edge is not stopped there. Otherwise holes appear between cheek and ear.
- Fine relief (pores) fades with distance. Check that it is at least as clear as before: soft shadows make the old relief look weaker.
- Light sources in the scene should light the figure. This is the strongest single improvement: a glowing line that lights the skin beside it.
- Few clear grains look better than a haze of many. A haze greys the colours behind it. Judge from near and from far.

Look at enlarged spots, not at the whole picture: eyes, lips, nostrils, ears, between fingers, armpits, the neck.
