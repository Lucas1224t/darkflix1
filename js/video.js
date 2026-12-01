/* ==========================================================
   DarkFlix — player do YouTube (js/video.js)
   - DARKFLIX_YOUTUBE é declarado UMA única vez, aqui.
   - Cole em cada slug um link de reprodução direta para o vídeo
     abrir dentro do site (watch?v=, youtu.be/, embed/, shorts/, live/).
   - Links youtube.com/results?search_query= NÃO são reprodução direta:
     abrem a pesquisa do YouTube em uma nova aba.
   ========================================================== */

const DARKFLIX_YOUTUBE = {
    // SÉRIES
    "stranger-things": "https://www.youtube.com/results?search_query=Stranger+Things+trailer+oficial",
    "round-6": "https://www.youtube.com/results?search_query=Round+6+trailer+oficial",

    // FILMES CLÁSSICOS
    "a-noite-dos-mortos-vivos": "https://www.youtube.com/watch?v=aGBk70oIqQ0",
    "carnaval-das-almas": "https://www.youtube.com/results?search_query=Carnival+of+Souls+1962+full+movie",
    "o-ultimo-homem-na-terra": "https://www.youtube.com/results?search_query=The+Last+Man+on+Earth+1964+full+movie",
    "a-pequena-loja-dos-horrores": "https://www.youtube.com/results?search_query=The+Little+Shop+of+Horrors+1960+full+movie",
    "a-casa-da-colina": "https://www.youtube.com/results?search_query=House+on+Haunted+Hill+1959+full+movie",
    "plano-9-do-espaco-sideral": "https://www.youtube.com/watch?v=p3OSwL18XoM",
    "o-monstro-do-mar": "https://www.youtube.com/results?search_query=O+Monstro+do+Mar+filme",
    "o-fantasma-da-opera": "https://www.youtube.com/results?search_query=The+Phantom+of+the+Opera+1925+full+movie",
    "o-general": "https://www.youtube.com/results?search_query=The+General+1926+Buster+Keaton+full+movie",
    "o-garoto": "https://www.youtube.com/watch?v=0wg7QjQztlk",

    // FILMES
    "f1": "https://www.youtube.com/watch?v=92uUlxmzDCg",
    "o-protetor": "https://www.youtube.com/results?search_query=O+Protetor+filme+trailer",
    "jaula-mental": "https://www.youtube.com/results?search_query=Jaula+Mental+filme+trailer",
    "encurralados": "https://www.youtube.com/results?search_query=Encurralados+filme+trailer",
    "moonfall": "https://www.youtube.com/results?search_query=Moonfall+trailer+oficial",
    "o-abismo": "https://www.youtube.com/results?search_query=O+Abismo+filme+trailer",
    "alma-de-cacador": "https://www.youtube.com/results?search_query=Alma+de+Ca%C3%A7ador+filme",
    "lift": "https://www.youtube.com/results?search_query=Lift+Netflix+trailer+oficial",

    // FILMES BRASILEIROS
    "2-coelhos": "https://www.youtube.com/results?search_query=2+Coelhos+filme+trailer",
    "assalto-ao-banco-central": "https://www.youtube.com/watch?v=OjNIrfnSd3U",
    "bacurau": "https://www.youtube.com/results?search_query=Bacurau+trailer+oficial",
    "c-o-e-comando-de-operacoes-especiais": "https://www.youtube.com/results?search_query=COE+filme+brasileiro",
    "disparos": "https://www.youtube.com/results?search_query=Disparos+filme+brasileiro",
    "federal": "https://www.youtube.com/results?search_query=Federal+filme+brasileiro",
    "o-cangaceiro": "https://www.youtube.com/results?search_query=O+Cangaceiro+filme",
    "o-doutrinador": "https://www.youtube.com/results?search_query=O+Doutrinador+trailer+oficial",
    "operacoes-especiais": "https://www.youtube.com/results?search_query=Opera%C3%A7%C3%B5es+Especiais+filme+trailer",
    "reza-a-lenda": "https://www.youtube.com/results?search_query=Reza+a+Lenda+filme+trailer",
    "rota-comando": "https://www.youtube.com/results?search_query=Rota+Comando+filme",
    "seguranca-nacional": "https://www.youtube.com/results?search_query=Seguran%C3%A7a+Nacional+filme+brasileiro",
    "tropa-de-elite": "https://www.youtube.com/results?search_query=Tropa+de+Elite+filme+trailer",
    "tropa-de-elite-2": "https://www.youtube.com/results?search_query=Tropa+de+Elite+2+filme+trailer"
};

/* ---------- Extração do ID do vídeo ---------- */

function darkflixEhPesquisa(link) {
    try {
        const url = new URL(link);
        return /(^|\.)youtube\.com$/.test(url.hostname) && url.pathname.replace(/\/+$/, "") === "/results";
    } catch (erro) {
        return false;
    }
}

function darkflixExtrairIdYoutube(link) {
    if (!link) return null;

    try {
        const url = new URL(link);
        const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");
        let id = null;

        if (host === "youtu.be") {
            id = url.pathname.split("/").filter(Boolean)[0] || null;
        } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
            const partes = url.pathname.split("/").filter(Boolean);
            if (partes[0] === "watch") {
                id = url.searchParams.get("v");
            } else if (["embed", "shorts", "live"].indexOf(partes[0]) !== -1) {
                id = partes[1] || null;
            }
        }

        return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    } catch (erro) {
        return null;
    }
}

/* ---------- Aviso leve (usa o #toast do site, se existir) ---------- */

function darkflixAviso(mensagem) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = mensagem;
    toast.classList.add("show");
    setTimeout(function () { toast.classList.remove("show"); }, 3200);
}

/* ---------- Abrir / fechar o player ---------- */

let darkflixUltimoBotao = null;

function darkflixAbrirYoutube(slug, titulo) {
    const link = DARKFLIX_YOUTUBE[slug];

    if (!link) {
        darkflixAviso("Vídeo não cadastrado para " + titulo + ".");
        return;
    }

    // Pesquisa não é vídeo: abre a pesquisa no YouTube, sem fingir que é o filme.
    if (darkflixEhPesquisa(link)) {
        window.open(link, "_blank", "noopener,noreferrer");
        darkflixAviso("Abrindo a pesquisa do YouTube para " + titulo + ".");
        return;
    }

    const videoId = darkflixExtrairIdYoutube(link);
    if (!videoId) {
        darkflixAviso("Link do YouTube inválido para " + titulo + ".");
        return;
    }

    const modal = document.getElementById("youtubePlayerModal");
    const container = document.getElementById("youtubeFrameContainer");
    const tituloPlayer = document.getElementById("youtubePlayerTitle");
    const botaoAbrir = document.getElementById("openYoutubeButton");

    if (!modal || !container || !tituloPlayer || !botaoAbrir) {
        window.open("https://www.youtube.com/watch?v=" + videoId, "_blank", "noopener,noreferrer");
        return;
    }

    tituloPlayer.textContent = titulo;
    botaoAbrir.href = "https://www.youtube.com/watch?v=" + videoId;
    container.innerHTML = "";

    const iframe = document.createElement("iframe");
    iframe.src = "https://www.youtube.com/embed/" + videoId + "?autoplay=1&rel=0";
    iframe.title = titulo;
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";

    container.appendChild(iframe);
    modal.hidden = false;
    document.body.classList.add("locked");

    const fechar = document.getElementById("closeYoutubePlayer");
    if (fechar) fechar.focus();
}

function darkflixFecharYoutube() {
    const modal = document.getElementById("youtubePlayerModal");
    const container = document.getElementById("youtubeFrameContainer");
    const estavaAberto = modal && !modal.hidden;

    // Remover o iframe interrompe o áudio e o vídeo.
    if (container) container.innerHTML = "";
    if (modal) modal.hidden = true;
    if (estavaAberto) document.body.classList.remove("locked");

    if (estavaAberto && darkflixUltimoBotao && document.contains(darkflixUltimoBotao)) {
        darkflixUltimoBotao.focus();
    }
    darkflixUltimoBotao = null;
}

/* ---------- Ligação com a página ---------- */

function darkflixIniciar() {
    const fechar = document.getElementById("closeYoutubePlayer");
    if (fechar) fechar.addEventListener("click", darkflixFecharYoutube);

    // Clique fora do painel (no fundo escuro) fecha o player.
    const modal = document.getElementById("youtubePlayerModal");
    if (modal) {
        modal.addEventListener("click", function (evento) {
            if (evento.target === modal) darkflixFecharYoutube();
        });
    }

    // Tecla ESC fecha o player.
    document.addEventListener("keydown", function (evento) {
        if (evento.key === "Escape") darkflixFecharYoutube();
    });

    // Botões ▶ dos cards (inclui cards clonados em busca, Minha Lista e curtidos).
    document.addEventListener("click", function (evento) {
        const botao = evento.target.closest(".movie-card a.round-btn");
        if (!botao) return;

        const card = botao.closest(".movie-card");
        const slug = card && card.dataset.slug;
        if (!slug || !Object.prototype.hasOwnProperty.call(DARKFLIX_YOUTUBE, slug)) return;

        evento.preventDefault();
        darkflixUltimoBotao = botao;

        const titulo = (card.querySelector(".card-title") || {}).textContent;
        darkflixAbrirYoutube(slug, titulo ? titulo.trim() : slug);
    });

    // Botão Assistir do destaque (Stranger Things).
    const assistirDestaque = document.querySelector(".hero-actions .btn-light");
    if (assistirDestaque) {
        assistirDestaque.addEventListener("click", function (evento) {
            evento.preventDefault();
            darkflixUltimoBotao = assistirDestaque;
            darkflixAbrirYoutube("stranger-things", "Stranger Things");
        });
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", darkflixIniciar);
} else {
    darkflixIniciar();
}
