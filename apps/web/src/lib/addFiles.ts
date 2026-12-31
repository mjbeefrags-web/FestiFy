/** Songs from this device, dropped on the page or picked: into the library. */
import { api } from "../api/client";
import { invalidateLibrary, keys, queryClient } from "../api/hooks";
import { toast } from "../components/ui";

const SONG = /\.(mp3|m4a|aac|flac|ogg|opus|wav|webm)$/i;

export async function addFiles(list: Iterable<File>): Promise<void> {
  const files = [...list].filter((f) => SONG.test(f.name));
  if (!files.length) return toast("Those files aren't songs Festi can play.", "error");
  toast(`Adding ${files.length === 1 ? files[0].name : `${files.length} songs`}…`);
  try {
    const added = await api.upload(files);
    toast(!added.length ? "Those songs are already in your library" : `Added ${added.length === 1 ? added[0].title : `${added.length} songs`} to your library`);
  } catch (err) {
    toast((err as Error).message, "error");
  }
  invalidateLibrary();
  void queryClient.invalidateQueries({ queryKey: keys.home });
}
