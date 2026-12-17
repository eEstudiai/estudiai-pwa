import { supabase } from "./supabase";

export type TopicoApostila = { name: string; pages: string };

export type ApostilaParaPlano = {
  id: string;
  title: string;
  topics: TopicoApostila[];
};

export type ItemPlano = {
  id: string;
  plan_id: string;
  day_date: string;
  position: number;
  kind: "study" | "review";
  material_id: string | null;
  material_title: string;
  topic: string;
  pages: string;
  minutes: number;
  done: boolean;
  done_at: string | null;
};

export type PlanoEstudo = {
  id: string;
  title: string;
  exam_date: string;
  start_date: string;
  hours_per_day: number;
  weekdays: number[];
  status: "active" | "archived";
  created_at: string;
};

type ItemNovo = Omit<ItemPlano, "id" | "plan_id" | "done" | "done_at">;

export const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

/* ---------- datas (sempre como texto AAAA-MM-DD, no fuso do aparelho) ---------- */

export function paraTexto(d: Date) {
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

export function deTexto(texto: string) {
  const [a, m, d] = texto.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function formatarDataBR(texto: string) {
  const [a, m, d] = texto.split("-");
  return `${d}/${m}/${a}`;
}

/* Aceita "30/12/2026" ou "30122026" e devolve "2026-12-30" (ou null). */
export function lerDataBR(entrada: string): string | null {
  const numeros = entrada.replace(/\D/g, "");
  if (numeros.length !== 8) return null;
  const d = Number(numeros.slice(0, 2));
  const m = Number(numeros.slice(2, 4));
  const a = Number(numeros.slice(4, 8));
  const data = new Date(a, m - 1, d);
  if (
    data.getFullYear() !== a ||
    data.getMonth() !== m - 1 ||
    data.getDate() !== d
  ) {
    return null;
  }
  return paraTexto(data);
}

/* ---------- planejador ---------- */

export type EntradaPlano = {
  apostilas: ApostilaParaPlano[];
  inicio: string; // AAAA-MM-DD
  prova: string; // AAAA-MM-DD
  horasPorDia: number;
  diasSemana: number[]; // 0 = domingo ... 6 = sabado
};

export type ResultadoPlano = {
  itens: ItemNovo[];
  diasDeEstudo: number;
  diasDeRevisao: number;
  minutosPorAssunto: number;
  minutosRevisao: number;
  apertado: boolean;
};

/*
  Distribui os assuntos das apostilas pelos dias disponiveis ate a prova.
  - Dias de estudo: do inicio ate o dia anterior a prova, so nos dias da
    semana escolhidos.
  - Os ultimos ~25% dos dias (pelo menos 1, quando houver 4 ou mais dias)
    viram revisao dos assuntos ja estudados.
  - O tempo diario (horas) e dividido entre os assuntos do dia.
*/
export function montarPlano(entrada: EntradaPlano): ResultadoPlano {
  const topicos: { apostila: ApostilaParaPlano; topico: TopicoApostila }[] = [];
  for (const apostila of entrada.apostilas) {
    for (const topico of apostila.topics) {
      topicos.push({ apostila, topico });
    }
  }

  if (topicos.length === 0) {
    throw new Error("As apostilas escolhidas não têm assuntos para estudar.");
  }

  const dias: string[] = [];
  const fim = deTexto(entrada.prova);
  for (
    let d = deTexto(entrada.inicio);
    d < fim;
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
  ) {
    if (entrada.diasSemana.includes(d.getDay())) {
      dias.push(paraTexto(d));
    }
  }

  if (dias.length === 0) {
    throw new Error(
      "Não há dias de estudo entre hoje e a prova com os dias da semana escolhidos."
    );
  }

  const diasRevisao = dias.length >= 4 ? Math.max(1, Math.round(dias.length * 0.25)) : 0;
  const diasEstudo = dias.length - diasRevisao;
  const orcamento = Math.round(entrada.horasPorDia * 60);

  const itens: ItemNovo[] = [];

  const distribuir = (
    datas: string[],
    lista: typeof topicos,
    kind: "study" | "review"
  ) => {
    const porDia = Math.ceil(lista.length / datas.length);
    const minutos = Math.max(5, Math.min(90, Math.floor(orcamento / porDia)));
    let indice = 0;

    datas.forEach((data) => {
      const doDia = lista.slice(indice, indice + porDia);
      indice += porDia;
      doDia.forEach((item, posicao) => {
        itens.push({
          day_date: data,
          position: posicao,
          kind,
          material_id: item.apostila.id,
          material_title: item.apostila.title,
          topic: item.topico.name,
          pages: item.topico.pages || "",
          minutes: minutos,
        });
      });
    });

    return minutos;
  };

  const minutosEstudo = distribuir(dias.slice(0, diasEstudo), topicos, "study");
  const minutosRevisao =
    diasRevisao > 0
      ? distribuir(dias.slice(diasEstudo), topicos, "review")
      : minutosEstudo;

  return {
    itens,
    diasDeEstudo: diasEstudo,
    diasDeRevisao: diasRevisao,
    minutosPorAssunto: minutosEstudo,
    minutosRevisao,
    apertado: minutosEstudo < 15,
  };
}

/* ---------- acesso ao Supabase ---------- */

export async function listarAssuntosDaApostila(
  materialId: string
): Promise<TopicoApostila[]> {
  const { data, error } = await supabase.functions.invoke(
    "list-material-topics",
    { body: { materialId } }
  );

  if (error || !data?.ok || !Array.isArray(data.topics)) {
    let detalhe = "";
    try {
      const resposta = (error as any)?.context;
      if (resposta && typeof resposta.json === "function") {
        detalhe = String((await resposta.json())?.error || "");
      }
    } catch {
      detalhe = "";
    }
    throw new Error(
      data?.error ||
        detalhe ||
        "Não foi possível listar os assuntos de uma das apostilas agora."
    );
  }

  return data.topics as TopicoApostila[];
}

function mensagemDoErro(error: { message?: string } | null) {
  const texto = error?.message || "";
  const marca = "PLANO_ESTUDO_MAXIMO:";
  const pos = texto.indexOf(marca);
  return pos >= 0 ? texto.slice(pos + marca.length).trim() : texto;
}

export async function criarPlano(params: {
  titulo: string;
  entrada: EntradaPlano;
  itens: ItemNovo[];
}): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Usuário não autenticado.");

  const { data: plano, error } = await supabase
    .from("study_plans")
    .insert({
      user_id: user.id,
      title: params.titulo,
      exam_date: params.entrada.prova,
      start_date: params.entrada.inicio,
      hours_per_day: params.entrada.horasPorDia,
      weekdays: params.entrada.diasSemana,
    })
    .select("id")
    .single();

  if (error || !plano) {
    throw new Error(mensagemDoErro(error) || "Não foi possível criar o plano.");
  }

  const linhas = params.itens.map((i) => ({
    ...i,
    plan_id: plano.id,
    user_id: user.id,
  }));

  const { error: erroItens } = await supabase
    .from("study_plan_items")
    .insert(linhas);

  if (erroItens) {
    await supabase.from("study_plans").delete().eq("id", plano.id);
    throw new Error("Não foi possível salvar os dias do plano. Tente de novo.");
  }

  return plano.id as string;
}

export async function listarPlanos(): Promise<PlanoEstudo[]> {
  const { data, error } = await supabase
    .from("study_plans")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error("Não foi possível carregar seus planos.");
  return (data ?? []) as PlanoEstudo[];
}

export async function carregarPlano(id: string) {
  const [{ data: plano, error }, { data: itens, error: erroItens }] =
    await Promise.all([
      supabase.from("study_plans").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("study_plan_items")
        .select("*")
        .eq("plan_id", id)
        .order("day_date", { ascending: true })
        .order("position", { ascending: true }),
    ]);

  if (error || erroItens || !plano) {
    throw new Error("Não foi possível carregar o plano.");
  }

  return { plano: plano as PlanoEstudo, itens: (itens ?? []) as ItemPlano[] };
}

export async function marcarItem(id: string, feito: boolean) {
  const { error } = await supabase
    .from("study_plan_items")
    .update({ done: feito, done_at: feito ? new Date().toISOString() : null })
    .eq("id", id);

  if (error) throw new Error("Não foi possível atualizar a tarefa.");
}

export async function arquivarPlano(id: string) {
  const { error } = await supabase
    .from("study_plans")
    .update({ status: "archived" })
    .eq("id", id);

  if (error) throw new Error("Não foi possível arquivar o plano.");
}

export async function excluirPlano(id: string) {
  const { error } = await supabase.from("study_plans").delete().eq("id", id);
  if (error) throw new Error("Não foi possível excluir o plano.");
}
