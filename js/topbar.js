// js/topbar.js
// Barra do topo (busca, sino e foto): o botão de perfil abre o Perfil e o sino abre o pop-up de notificações.
import { supabase } from "./supabaseClient.js";

const cabecalho = document.querySelector("header");
const sino = cabecalho?.querySelector(".fa-bell")?.closest("button");
const usuario = cabecalho?.querySelector(".fa-user")?.closest("button");

if (usuario) {
  usuario.type = "button";
  usuario.title = "Meu perfil";
  usuario.setAttribute("aria-label", "Meu perfil");
  usuario.addEventListener("click", () => { location.href = "perfil.html"; });
}

function esc(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function tempoRelativo(iso) {
  if (!iso) return "";
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return "agora";
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `há ${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  return diffD === 1 ? "ontem" : `há ${diffD} dias`;
}

if (sino && !sino.dataset.shNotifInit) {
  sino.dataset.shNotifInit = "1";
  sino.type = "button";
  sino.setAttribute("aria-label", "Notificações");
  sino.setAttribute("aria-expanded", "false");

  let badge = sino.querySelector(".bg-red-500");
  if (!badge) {
    badge = document.createElement("span");
    badge.className = "absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-pageBg";
    sino.append(badge);
  }
  badge.hidden = true;

  const painel = document.createElement("div");
  painel.className = "sh-notif";
  painel.hidden = true;
  painel.setAttribute("role", "dialog");
  painel.setAttribute("aria-label", "Notificações");
  Object.assign(painel.style, {
    position: "absolute",
    top: "calc(100% + 12px)",
    right: "0",
    width: "340px",
    maxWidth: "calc(100vw - 2rem)",
    backgroundColor: "#ffffff",
    borderRadius: "1rem",
    boxShadow: "0 15px 35px rgba(11, 31, 68, 0.16)",
    border: "1px solid #e5e7eb",
    zIndex: "50",
    overflow: "hidden",
    fontFamily: "'Nunito', sans-serif",
    color: "#0B1F44",
  });

  sino.parentElement.style.position = "relative";
  sino.parentElement.append(painel);

  const CHAVE_LIDAS = "studyholics_notif_lidas_v2";
  let itens = [];

  function obterLidas() {
    try { return new Set(JSON.parse(localStorage.getItem(CHAVE_LIDAS) || "[]")); }
    catch { return new Set(); }
  }

  function salvarLidas(set) {
    try { localStorage.setItem(CHAVE_LIDAS, JSON.stringify([...set].slice(-120))); }
    catch { /* ignora */ }
  }

  function renderizarPainel() {
    const lidas = obterLidas();
    const naoLidas = itens.filter(n => !lidas.has(n.id));
    badge.hidden = naoLidas.length === 0;

    const listaHtml = itens.length
      ? itens.map(n => {
          const lida = lidas.has(n.id);
          return `
            <a href="${esc(n.link)}" data-notif-id="${esc(n.id)}" style="display:flex;gap:12px;align-items:flex-start;padding:12px 16px;text-decoration:none;color:inherit;background:${lida ? "#ffffff" : "#f0fdf9"};border-bottom:1px solid #f3f4f6;transition:background .15s;">
              <div style="width:34px;height:34px;border-radius:50%;background:${n.corBg};color:${n.corIcone};display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:2px;">
                <i class="fas ${n.icone}" style="font-size:14px;"></i>
              </div>
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;">
                  <p style="margin:0;font-size:13px;font-weight:${lida ? "700" : "800"};color:#0B1F44;line-height:1.3;">${esc(n.titulo)}</p>
                  ${n.quando ? `<span style="font-size:10px;font-weight:700;color:#94a3b8;white-space:nowrap;">${esc(n.quando)}</span>` : ""}
                </div>
                <p style="margin:3px 0 0;font-size:12px;color:#6b7280;line-height:1.35;">${esc(n.descricao)}</p>
              </div>
              ${lida ? "" : '<span style="width:8px;height:8px;border-radius:50%;background:#44BBA4;flex-shrink:0;margin-top:6px;"></span>'}
            </a>`;
        }).join("")
      : `<p style="padding:24px 16px;margin:0;text-align:center;font-size:13px;color:#6b7280;">Tudo em dia! Nenhuma notificação nova.</p>`;

    painel.innerHTML = `
      <div style="padding:14px 16px;border-bottom:1px solid #f3f4f6;display:flex;align-items:center;justify-content:space-between;background:#f8fafc;">
        <strong style="font-size:14px;font-weight:800;color:#0B1F44;">Notificações ${naoLidas.length > 0 ? `(${naoLidas.length})` : ""}</strong>
        ${naoLidas.length > 0 ? '<button type="button" id="sh-marcar-lidas" style="background:none;border:none;color:#44BBA4;font-size:12px;font-weight:800;cursor:pointer;padding:0;">Marcar tudo como lido</button>' : ""}
      </div>
      <div style="max-height:330px;overflow-y:auto;">${listaHtml}</div>
    `;

    painel.querySelector("#sh-marcar-lidas")?.addEventListener("click", e => {
      e.stopPropagation();
      const set = obterLidas();
      itens.forEach(n => set.add(n.id));
      salvarLidas(set);
      renderizarPainel();
    });

    painel.querySelectorAll("[data-notif-id]").forEach(el => {
      el.addEventListener("click", () => {
        const set = obterLidas();
        set.add(el.dataset.notifId);
        salvarLidas(set);
      });
    });
  }

  async function carregarNotificacoes() {
    const hoje = new Date().toLocaleDateString("en-CA");
    const lista = [];

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const uid = session.user.id;
        const [
          { data: ofensiva },
          { data: grupos },
          { data: ofensivasGrupos },
          { data: historico },
        ] = await Promise.all([
          supabase.rpc("gam_ofensiva"),
          supabase.rpc("grupo_listar"),
          supabase.rpc("grupos_ofensivas_usuario"),
          supabase.from("gam_pontos_historico")
            .select("id, motivo, pontos, criado_em")
            .eq("id_usuario", uid)
            .order("criado_em", { ascending: false })
            .limit(3),
        ]);

        const listaGrupos = Array.isArray(grupos) ? grupos : [];
        const mapaStreaks = ofensivasGrupos && typeof ofensivasGrupos === "object" ? ofensivasGrupos : {};

        // 1. Mensagens e publicações recentes nos grupos do usuário
        if (listaGrupos.length > 0) {
          const idsGrupos = listaGrupos.map(g => g.id);
          const nomesGrupos = Object.fromEntries(listaGrupos.map(g => [g.id, g.nome]));

          const [resultadosMsgs, { data: posts }] = await Promise.all([
            Promise.all(
              listaGrupos.map(g =>
                supabase.rpc("grupo_mensagens", { p_grupo: g.id }).then(({ data }) =>
                  (Array.isArray(data) ? data : []).map(m => ({ ...m, id_grupo: g.id }))
                )
              )
            ),
            supabase.from("grupo_postagem")
              .select("id, id_grupo, id_autor, autor, titulo, texto, criada_em")
              .in("id_grupo", idsGrupos)
              .neq("id_autor", uid)
              .order("criada_em", { ascending: false })
              .limit(4),
          ]);

          const msgs = resultadosMsgs
            .flat()
            .filter(m => String(m.id_usuario) !== String(uid))
            .sort((a, b) => Date.parse(b.criada_em) - Date.parse(a.criada_em))
            .slice(0, 5);

          msgs.forEach(m => {
            const autor = m.nome ? `${m.nome}: ` : "";
            const resumoMsg = `${autor}${m.texto || "Enviou uma mensagem"}`.slice(0, 65);
            lista.push({
              id: `msg-${m.id}`,
              icone: "fa-comments",
              corBg: "#e0f2fe",
              corIcone: "#0284c7",
              titulo: `Nova mensagem em ${nomesGrupos[m.id_grupo] || "Grupo"}`,
              descricao: resumoMsg,
              link: `grupos.html?grupo=${encodeURIComponent(m.id_grupo)}`,
              quando: tempoRelativo(m.criada_em),
            });
          });

          (posts || []).forEach(p => {
            const autor = p.autor ? `${p.autor}: ` : "";
            const resumoPost = `${autor}${p.titulo || p.texto || "Nova publicação no feed"}`.slice(0, 65);
            lista.push({
              id: `post-${p.id}`,
              icone: "fa-newspaper",
              corBg: "#e0e7ff",
              corIcone: "#4338ca",
              titulo: `Novo post em ${nomesGrupos[p.id_grupo] || "Grupo"}`,
              descricao: resumoPost,
              link: `grupos.html?grupo=${encodeURIComponent(p.id_grupo)}`,
              quando: tempoRelativo(p.criada_em),
            });
          });
        }

        // 2. Alerta de ofensiva coletiva de grupo em risco hoje
        listaGrupos.forEach(g => {
          const st = mapaStreaks[String(g.id)];
          if (st && Number(st.dias_seguidos) > 0 && !st.ativa_hoje) {
            const disc = Array.isArray(g.disciplinas) && g.disciplinas[0]
              ? `?disciplina=${encodeURIComponent(g.disciplinas[0])}`
              : "";
            lista.push({
              id: `grupo-risco-${g.id}-${hoje}`,
              icone: "fa-fire",
              corBg: "#ffedd5",
              corIcone: "#ea580c",
              titulo: `Ofensiva em risco: ${g.nome}`,
              descricao: `O grupo está com ${st.dias_seguidos} ${st.dias_seguidos === 1 ? "dia" : "dias"} seguidos, mas ninguém estudou hoje ainda!`,
              link: `pomodoro.html${disc}`,
              quando: "hoje",
            });
          }
        });

        // 3. Status da ofensiva individual de estudo
        const dias = Number(ofensiva) || 0;
        if (dias > 0) {
          lista.push({
            id: `ofensiva-${hoje}-${dias}`,
            icone: "fa-fire",
            corBg: "#ffedd5",
            corIcone: "#ea580c",
            titulo: `Ofensiva pessoal: ${dias} ${dias === 1 ? "dia" : "dias"}!`,
            descricao: "Continue concluindo sessões Pomodoro para manter sua sequência.",
            link: "pomodoro.html",
            quando: "hoje",
          });
        } else {
          lista.push({
            id: `lembrete-${hoje}`,
            icone: "fa-clock",
            corBg: "#ccfbf1",
            corIcone: "#0d9488",
            titulo: "Hora de focar nos estudos",
            descricao: "Conclua uma sessão de pelo menos 10 min hoje para iniciar sua ofensiva.",
            link: "pomodoro.html",
            quando: "hoje",
          });
        }

        // 4. Últimos pontos e conquistas do usuário
        (historico || []).forEach(h => {
          if (!h.pontos || Number(h.pontos) <= 0) return;
          lista.push({
            id: `pts-${h.id}`,
            icone: "fa-star",
            corBg: "#fef3c7",
            corIcone: "#d97706",
            titulo: `+${h.pontos} pontos ganhos`,
            descricao: h.motivo || "Recompensa de atividade no Studyholics.",
            link: "perfil.html",
            quando: tempoRelativo(h.criado_em),
          });
        });

        if (listaGrupos.length === 0) {
          lista.push({
            id: "dica-grupos",
            icone: "fa-users",
            corBg: "#e0e7ff",
            corIcone: "#4338ca",
            titulo: "Estude em comunidade",
            descricao: "Entre ou crie um grupo para manter ofensiva coletiva e disputar o ranking.",
            link: "grupos.html",
          });
        }
      }
    } catch (err) {
      console.warn("Não foi possível carregar notificações dinâmicas:", err);
    }

    itens = lista;
    renderizarPainel();
  }

  const fechar = () => { painel.hidden = true; sino.setAttribute("aria-expanded", "false"); };
  sino.addEventListener("click", e => {
    e.stopPropagation();
    const abrindo = painel.hidden;
    painel.hidden = !abrindo;
    sino.setAttribute("aria-expanded", String(abrindo));
    if (abrindo) carregarNotificacoes();
  });
  document.addEventListener("click", e => { if (!painel.contains(e.target)) fechar(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") fechar(); });

  carregarNotificacoes();
  setInterval(() => {
    if (!document.hidden) carregarNotificacoes();
  }, 25000);
}
