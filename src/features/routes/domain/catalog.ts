export const themes = {
  "Obsidian Dark": ["#101010", "#fffffb"],
  "Lab White": ["#fffffb", "#000000"],
  Blueprint: ["#143684", "#ffffff"],
} as const;
export type Theme = keyof typeof themes;

export const formats = [
  { name: "Digital PDF", price: 19, detail: "300 DPI" },
  { name: "Unframed", price: 49, detail: "18 × 24 in" },
  { name: "Framed", price: 99, detail: "18 × 24 in" },
];

export const fields = {
  title: "Title",
  location: "Location / date",
  distance: "Distance",
  time: "Finish time",
  elevation: "Elevation",
};
export type Details = Record<keyof typeof fields, string>;

// Illustrative artwork only. Replace with projected GPX coordinates in Step 3.
export const samples = [
  {
    title: "NYC Marathon", location: "New York City, USA / 2026",
    distance: "42.195 km", time: "03:42:18", elevation: "286 m",
    path: "M114 389 L147 373 151 365 148 356 157 346 166 348 170 343 185 349 224 276 219 271 221 261 226 258 232 249 251 244 252 234 262 225 262 219 270 201 272 183 277 176 277 164 285 154 287 143 293 138 287 131 291 125 283 116 255 102 250 105 297 19 304 23 312 13 322 18 316 27 322 30 319 37 306 34 297 44 291 42 252 113 250 125 242 130 237 144 231 145 225 156 212 150 215 141",
  },
  {
    title: "Berlin Marathon", location: "Berlin, Germany / 2026",
    distance: "42.195 km", time: "03:42:18", elevation: "73 m",
    path: "M192 155 L112 162 106 151 95 152 91 131 127 122 144 130 160 122 185 117 189 98 215 101 230 90 242 113 260 105 282 127 302 123 316 151 347 176 338 194 320 188 299 209 278 199 253 223 248 216 216 230 187 220 169 242 150 237 128 267 131 275 94 302 77 278 92 257 71 211 94 199 134 205 151 191 197 203 219 182 248 193 266 177 250 154 206 154",
  },
  {
    title: "Sydney Marathon", location: "Sydney, Australia / 2026",
    distance: "42.195 km", time: "03:42:18", elevation: "317 m",
    path: "M166 42 L161 58 151 64 157 97 169 122 165 139 172 170 164 184 174 208 147 213 139 203 121 210 115 237 98 245 82 227 94 215 113 219 122 205 143 198 169 189 181 218 176 236 202 275 227 303 221 316 250 349 275 321 303 311 318 283 306 262 278 255 258 272 252 292 277 310 297 296 303 277 277 268 258 294 227 285 185 232 189 198 183 155 201 150 214 164 217 184 242 171 231 149 204 132 191 137 187 118",
  },
];

export function sampleDetails(index: number): Details {
  const { title, location, distance, time, elevation } = samples[index];
  return { title, location, distance, time, elevation };
}
