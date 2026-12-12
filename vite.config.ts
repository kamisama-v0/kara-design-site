import {defineConfig} from "vite";
import {resolve} from "node:path";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  plugins:[tailwindcss()],
  build:{outDir:"dist",emptyOutDir:true,rollupOptions:{input:{
    main:resolve(import.meta.dirname,"index.html"),
    groundUp:resolve(import.meta.dirname,"from-ground-up/index.html"),
    projectMap:resolve(import.meta.dirname,"project-map/index.html")
  }}}
});