import type { AppLocale } from "../locale/messages";

type WarmUpCopy = { title: string; directions: string };
type WarmUp = { minutes: number; copy: Record<AppLocale, WarmUpCopy> };

// Monday through Sunday. The input is the Home calendar date.
const weeklyWarmUps: readonly WarmUp[] = [
  {
    minutes: 5,
    copy: {
      "pt-BR": { title: "Aquecimento cromático", directions: "Toque as casas 1, 2, 3 e 4 em cada corda e faça o caminho de volta. Alterne as palhetadas para baixo e para cima. Mantenha a mão do braço relaxada." },
      "en-US": { title: "Chromatic warm-up", directions: "Play frets 1–2–3–4 on each string, then work your way back. Alternate downstrokes and upstrokes. Keep your fretting hand relaxed." },
    },
  },
  {
    minutes: 5,
    copy: {
      "pt-BR": { title: "Palhetada em cordas soltas", directions: "Alterne palhetadas para baixo e para cima em cada corda solta. Vá do Mi grave ao Mi agudo e volte, mantendo o ritmo e o volume das notas." },
      "en-US": { title: "Open-string picking", directions: "Alternate downstrokes and upstrokes on each open string. Move from low E to high E and back, keeping every note even." },
    },
  },
  {
    minutes: 5,
    copy: {
      "pt-BR": { title: "Troca limpa de acordes", directions: "Alterne entre Sol e Dó em posição aberta. Toque cada acorde devagar, deixe soar e ajuste os dedos que estiverem abafando alguma corda." },
      "en-US": { title: "Clean chord changes", directions: "Switch between open G and C. Strum each chord slowly, let it ring, and adjust any fingers that mute a string." },
    },
  },
  {
    minutes: 5,
    copy: {
      "pt-BR": {
        title: "Ligados leves",
        directions: "Na corda Si, palhete a 5ª casa e faça um hammer-on para a 7ª. Depois, faça um pull-off para voltar à 5ª sem palhetar. Repita na corda Sol, tentando manter todas as notas com o mesmo volume.",
      },
      "en-US": {
        title: "Light hammer-ons and pull-offs",
        directions: "On the B string, pick fret 5 and hammer on to fret 7. Pull off back to fret 5 without picking again. Repeat on the G string and aim for the same volume on each note.",
      },
    },
  },
  {
    minutes: 5,
    copy: {
      "pt-BR": {
        title: "Saltos entre cordas",
        directions: "Em cordas soltas, alterne entre Mi grave e Ré, depois entre Lá e Sol. Palhete para baixo na primeira corda de cada par e para cima na segunda. Comece devagar e evite tocar a corda do meio.",
      },
      "en-US": {
        title: "String skipping",
        directions: "Alternate between the open low E and D strings, then between the open A and G strings. Pick down on the first string in each pair and up on the second. Start slowly and avoid hitting the string in between.",
      },
    },
  },
  {
    minutes: 5,
    copy: {
      "pt-BR": {
        title: "Alternância de notas abafadas",
        directions: "Na corda Mi grave solta, toque duas notas deixando soar. Depois, toque duas com a lateral da mão da palheta apoiada de leve perto da ponte. Repita no mesmo ritmo e ajuste a pressão para que a nota abafada ainda tenha altura definida.",
      },
      "en-US": {
        title: "Open and palm-muted notes",
        directions: "Play two ringing notes on the open low E string, then two notes with the side of your picking hand resting lightly near the bridge. Repeat at a steady pace and adjust the pressure until the muted notes still have a clear pitch.",
      },
    },
  },
  {
    minutes: 5,
    copy: {
      "pt-BR": {
        title: "Ritmo com pausas",
        directions: "Use um acorde aberto de sua preferência e conte de um a quatro. Toque nos tempos um, dois e quatro, abafando as cordas com a mão da palheta no tempo três. Repita sem interromper a contagem.",
      },
      "en-US": {
        title: "Strumming with rests",
        directions: "Choose an open chord and count from one to four. Strum on beats one, two, and four. Use your picking hand to mute the strings on beat three. Repeat without interrupting the count.",
      },
    },
  },
];

export function getWarmUp(date: string, locale: AppLocale) {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  const warmUp = weeklyWarmUps[(weekday + 6) % 7]!;
  return {
    minutes: warmUp.minutes,
    ...warmUp.copy[locale],
    exerciseNames: Object.values(warmUp.copy).map(({ title }) => title),
  };
}
