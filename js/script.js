/* ==========================================================
   DarkFlix — script principal
   Perfis, busca, Minha Lista, curtidas, cadastro, trailer e
   cabeçalho. O player do YouTube dos botões ▶ fica em js/video.js
   ========================================================== */

const paginaHtml = document.documentElement;
const estaNaPaginaInicial = paginaHtml.dataset.pagina === "inicio";
const prefixoCaminho = estaNaPaginaInicial ? "" : "../";

const parametros = new URLSearchParams(window.location.search);
const querTrocarPerfil = parametros.has("trocar-perfil") || parametros.has("Trocar perfil");

const abertoSemServidor = window.location.protocol === "file:";
if (abertoSemServidor) {
  paginaHtml.classList.add("aberto-sem-servidor");
}

/* ---------- Memória (sessionStorage / localStorage) ---------- */

function lerMemoria(tipo, chave) {
  try {
    const memoria = tipo === "sessao" ? sessionStorage : localStorage;
    return JSON.parse(memoria.getItem(chave));
  } catch (erro) {
    return null;
  }
}

function salvarMemoria(tipo, chave, valor) {
  try {
    const memoria = tipo === "sessao" ? sessionStorage : localStorage;
    memoria.setItem(chave, JSON.stringify(valor));
  } catch (erro) {
    /* armazenamento indisponível: o site continua funcionando sem salvar */
  }
}

/* ---------- Utilidades ---------- */

function normalizarTexto(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

let temporizadorToast = null;
function mostrarAviso(mensagem) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = mensagem;
  toast.classList.add("show");
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(function () {
    toast.classList.remove("show");
  }, 3200);
}

function codigoDoCard(card) {
  if (!card) return null;
  if (card.dataset && card.dataset.slug) return card.dataset.slug;
  const botao = card.querySelector("[data-id]");
  return botao ? botao.dataset.id : null;
}

/* ---------- Catálogo (cards originais da página) ---------- */

const catalogoPorCodigo = {};

function montarCatalogo() {
  const cards = document.querySelectorAll("#catalog .cards > .movie-card");
  cards.forEach(function (card) {
    const codigo = codigoDoCard(card);
    if (codigo && !catalogoPorCodigo[codigo]) {
      catalogoPorCodigo[codigo] = card;
    }
  });
}

/* ---------- Perfis ---------- */

function aplicarPerfil(avatar) {
  if (!avatar) return;
  const imagem = document.getElementById("activeAvatar");
  if (imagem) imagem.src = prefixoCaminho + "img/" + avatar + ".png";
}

function mostrarTelaDePerfis() {
  const overlay = document.getElementById("profileOverlay");
  if (!overlay) return;
  overlay.hidden = false;
  document.body.classList.add("locked");
}

function esconderTelaDePerfis() {
  const overlay = document.getElementById("profileOverlay");
  if (overlay) overlay.hidden = true;
  document.body.classList.remove("locked");
}

function configurarTelaDePerfis() {
  const botaoTrocar = document.getElementById("changeProfile");
  const avatarSalvo = lerMemoria("local", "darkflix-avatar");
  const sessaoAtiva = lerMemoria("sessao", "perfil");

  if (avatarSalvo) aplicarPerfil(avatarSalvo);

  if (estaNaPaginaInicial) {
    if (sessaoAtiva === null || querTrocarPerfil) {
      mostrarTelaDePerfis();
    } else if (botaoTrocar) {
      botaoTrocar.classList.remove("hidden");
    }

    document.querySelectorAll(".profile-choice").forEach(function (escolha) {
      escolha.addEventListener("click", function () {
        const avatar = escolha.dataset.profile;
        salvarMemoria("sessao", "perfil", avatar);
        salvarMemoria("local", "darkflix-avatar", avatar);
        aplicarPerfil(avatar);
        esconderTelaDePerfis();
        if (botaoTrocar) botaoTrocar.classList.remove("hidden");
        if (querTrocarPerfil && window.history.replaceState) {
          window.history.replaceState(null, "", window.location.pathname + window.location.hash);
        }
      });
    });

    const gerenciar = document.getElementById("manageProfiles");
    if (gerenciar) {
      gerenciar.addEventListener("click", function () {
        mostrarAviso("Escolha um perfil para continuar.");
      });
    }

    if (botaoTrocar) {
      botaoTrocar.addEventListener("click", mostrarTelaDePerfis);
    }
  } else if (botaoTrocar) {
    botaoTrocar.addEventListener("click", function () {
      window.location.href = "../index.html?trocar-perfil";
    });
  }
}

/* ---------- Cabeçalho ---------- */

function configurarCabecalho() {
  const topo = document.getElementById("topbar");
  if (topo) {
    const atualizar = function () {
      topo.classList.toggle("solid", window.scrollY > 40);
    };
    window.addEventListener("scroll", atualizar, { passive: true });
    atualizar();
  }

  const links = document.querySelectorAll(".navlinks a");
  links.forEach(function (link) {
    link.addEventListener("click", function () {
      links.forEach(function (outro) { outro.classList.remove("active"); });
      link.classList.add("active");
    });
  });
}

/* ---------- Som do banner ---------- */

function configurarSomDoTreiler() {
  const botao = document.getElementById("heroSound");
  if (!botao) return;

  const audio = new Audio(prefixoCaminho + "audio/tudum.mp3");
  audio.preload = "none";

  botao.addEventListener("click", function () {
    if (audio.paused) {
      audio.currentTime = 0;
      audio.play().then(function () {
        botao.classList.add("selected");
        botao.title = "Desativar som do trailer";
      }).catch(function () {
        mostrarAviso("Não foi possível reproduzir o áudio.");
      });
    } else {
      audio.pause();
      botao.classList.remove("selected");
      botao.title = "Ativar som do trailer";
    }
  });

  audio.addEventListener("ended", function () {
    botao.classList.remove("selected");
    botao.title = "Ativar som do trailer";
  });
}

/* ---------- Minha Lista e curtidas ---------- */

function lerLista(chave) {
  const valor = lerMemoria("local", chave);
  return Array.isArray(valor) ? valor : [];
}

function atualizarBotoes(seletor, chave, textoAtivo, textoInativo) {
  const salvos = lerLista(chave);
  document.querySelectorAll(seletor).forEach(function (botao) {
    const ativo = salvos.indexOf(botao.dataset.id) !== -1;
    botao.classList.toggle("selected", ativo);
    botao.setAttribute("aria-pressed", ativo ? "true" : "false");
    if (!botao.classList.contains("round-btn")) {
      botao.innerHTML = ativo ? textoAtivo : textoInativo;
    } else if (seletor === ".list-toggle") {
      botao.textContent = ativo ? "✓" : "＋";
    }
  });
}

function desenharFileira(idContainer, idVazio, chave) {
  const container = document.getElementById(idContainer);
  if (!container) return;
  const vazio = document.getElementById(idVazio);
  const salvos = lerLista(chave);

  container.innerHTML = "";
  salvos.forEach(function (codigo) {
    const original = catalogoPorCodigo[codigo];
    if (original) container.appendChild(original.cloneNode(true));
  });

  if (vazio) vazio.classList.toggle("hidden", container.children.length > 0);
}

function atualizarListasECurtidas() {
  desenharFileira("myListCards", "emptyList", "darkflix-lista");
  desenharFileira("likedCards", "emptyLiked", "darkflix-curtidos");
  atualizarBotoes(".list-toggle", "darkflix-lista", "✓ &nbsp; Na Minha Lista", "＋ &nbsp; Minha Lista");
  atualizarBotoes(".like-toggle", "darkflix-curtidos", "👍 &nbsp; Curtido", "👍 &nbsp; Gostei");
}

function alternarItem(chave, codigo, mensagemAdd, mensagemRemove) {
  const salvos = lerLista(chave);
  const posicao = salvos.indexOf(codigo);
  if (posicao === -1) {
    salvos.push(codigo);
    mostrarAviso(mensagemAdd);
  } else {
    salvos.splice(posicao, 1);
    mostrarAviso(mensagemRemove);
  }
  salvarMemoria("local", chave, salvos);
  atualizarListasECurtidas();
}

function configurarMinhaLista() {
  atualizarListasECurtidas();

  document.addEventListener("click", function (evento) {
    const botaoLista = evento.target.closest(".list-toggle");
    if (botaoLista && botaoLista.dataset.id) {
      evento.preventDefault();
      alternarItem("darkflix-lista", botaoLista.dataset.id,
        "Adicionado à Minha Lista", "Removido da Minha Lista");
      return;
    }

    const botaoCurtir = evento.target.closest(".like-toggle");
    if (botaoCurtir && botaoCurtir.dataset.id) {
      evento.preventDefault();
      alternarItem("darkflix-curtidos", botaoCurtir.dataset.id,
        "Você curtiu este título", "Curtida removida");
    }
  });
}

/* ---------- Busca ---------- */

function configurarBusca() {
  const caixa = document.getElementById("searchbox");
  const alternar = document.getElementById("searchToggle");
  const campo = document.getElementById("searchInput");
  const painel = document.getElementById("searchResults");
  const resultados = document.getElementById("resultsCards");
  const semResultado = document.getElementById("emptySearch");
  const titulo = document.getElementById("resultsTitle");
  const hero = document.getElementById("hero");
  const catalogo = document.getElementById("catalog");

  if (!caixa || !alternar || !campo || !painel || !resultados) return;

  alternar.addEventListener("click", function () {
    const abrir = !caixa.classList.contains("open");
    caixa.classList.toggle("open", abrir);
    if (abrir) {
      campo.focus();
    } else {
      campo.value = "";
      buscar("");
    }
  });

  function buscar(textoBruto) {
    const termo = normalizarTexto(textoBruto);
    resultados.innerHTML = "";

    if (!termo) {
      painel.classList.remove("visible");
      if (hero) hero.classList.remove("hidden");
      if (catalogo) catalogo.classList.remove("hidden");
      if (semResultado) semResultado.classList.add("hidden");
      return;
    }

    let encontrados = 0;
    Object.keys(catalogoPorCodigo).forEach(function (codigo) {
      const card = catalogoPorCodigo[codigo];
      const ano = card.querySelector(".card-meta span:last-child");
      const alvo = normalizarTexto(
        (card.dataset.title || "") + " " + (card.dataset.kind || "") + " " + (ano ? ano.textContent : "")
      );
      if (alvo.indexOf(termo) !== -1) {
        resultados.appendChild(card.cloneNode(true));
        encontrados++;
      }
    });

    if (titulo) titulo.textContent = "Resultados para “" + textoBruto.trim() + "”";
    painel.classList.add("visible");
    if (hero) hero.classList.add("hidden");
    if (catalogo) catalogo.classList.add("hidden");
    if (semResultado) semResultado.classList.toggle("hidden", encontrados > 0);
    atualizarListasECurtidas();
  }

  campo.addEventListener("input", function () { buscar(campo.value); });
  campo.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape") {
      campo.value = "";
      buscar("");
      caixa.classList.remove("open");
      campo.blur();
    }
  });
}

/* ---------- Fileiras ---------- */

function configurarFileiras() {
  document.querySelectorAll(".see-all").forEach(function (link) {
    link.addEventListener("click", function (evento) {
      const destino = link.getAttribute("href");
      if (destino && destino.charAt(0) === "#" && destino.length > 1) {
        const alvo = document.querySelector(destino);
        if (alvo) {
          evento.preventDefault();
          alvo.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    });
  });
}

/* ---------- Modal de trailer (YouTube por ID, usado nas páginas de detalhe) ---------- */

function abrirTrailer(idVideo, titulo) {
  const modal = document.getElementById("trailerModal");
  const area = document.getElementById("modalVideo");
  const tituloModal = document.getElementById("modalTitle");
  if (!modal || !area) return;

  if (!/^[a-zA-Z0-9_-]{11}$/.test(idVideo || "")) {
    mostrarAviso("Trailer indisponível para este título.");
    return;
  }

  if (tituloModal) tituloModal.textContent = titulo || "Trailer";
  area.innerHTML = "";
  const quadro = document.createElement("iframe");
  quadro.src = "https://www.youtube.com/embed/" + idVideo + "?autoplay=1&rel=0";
  quadro.title = titulo || "Trailer";
  quadro.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  quadro.referrerPolicy = "strict-origin-when-cross-origin";
  area.appendChild(quadro);
  modal.hidden = false;
  document.body.classList.add("locked");
}

function fecharTrailer() {
  const modal = document.getElementById("trailerModal");
  const area = document.getElementById("modalVideo");
  if (area) area.innerHTML = "";
  if (modal) modal.hidden = true;
  document.body.classList.remove("locked");
}

function configurarTrailer() {
  const fechar = document.getElementById("closeModal");
  const modal = document.getElementById("trailerModal");
  if (fechar) fechar.addEventListener("click", fecharTrailer);
  if (modal) {
    modal.addEventListener("click", function (evento) {
      if (evento.target === modal) fecharTrailer();
    });
  }

  const assistirDetalhe = document.getElementById("detailPlay");
  if (assistirDetalhe) {
    assistirDetalhe.addEventListener("click", function () {
      abrirTrailer(assistirDetalhe.dataset.trailer, assistirDetalhe.dataset.title);
    });
  }

  const maisInfo = document.getElementById("moreInfo");
  if (maisInfo) {
    maisInfo.addEventListener("click", function () {
      window.location.href = "videos/detalhe-stranger-things.html";
    });
  }

  document.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape") {
      fecharTrailer();
      fecharCadastro();
    }
  });
}

/* ---------- Entrar / Registrar ---------- */

function fecharCadastro() {
  const modal = document.getElementById("registerModal");
  if (modal && !modal.hidden) {
    modal.hidden = true;
    document.body.classList.remove("locked");
  }
}

function configurarCadastro() {
  const entrar = document.getElementById("enterButton");
  const registrar = document.getElementById("registerButton");
  const modal = document.getElementById("registerModal");
  const fechar = document.getElementById("closeRegister");
  const formulario = document.getElementById("registerForm");
  const mensagem = document.getElementById("registerMessage");

  if (entrar) {
    entrar.addEventListener("click", function () {
      const conta = lerMemoria("local", "darkflix-conta");
      mostrarAviso(conta && conta.nome ? "Olá, " + conta.nome + "!" : "Crie uma conta em Registrar para começar.");
    });
  }

  if (!modal) return;

  if (registrar) {
    registrar.addEventListener("click", function () {
      modal.hidden = false;
      document.body.classList.add("locked");
      const nome = document.getElementById("registerName");
      if (nome) nome.focus();
    });
  }
  if (fechar) fechar.addEventListener("click", fecharCadastro);
  modal.addEventListener("click", function (evento) {
    if (evento.target === modal) fecharCadastro();
  });

  if (formulario) {
    formulario.addEventListener("submit", function (evento) {
      evento.preventDefault();
      const nome = document.getElementById("registerName").value.trim();
      const email = document.getElementById("registerEmail").value.trim();
      /* A senha NÃO é guardada: este cadastro é apenas demonstrativo. */
      salvarMemoria("local", "darkflix-conta", { nome: nome, email: email });
      if (mensagem) mensagem.textContent = "Conta criada neste navegador. Bem-vindo(a), " + nome + "!";
      mostrarAviso("Cadastro realizado, " + nome + "!");
      formulario.reset();
      setTimeout(fecharCadastro, 1400);
    });
  }
}

/* ---------- Aviso: abrir sem servidor ---------- */

function avisarSobreLiveServer() {
  if (abertoSemServidor) {
    mostrarAviso("Abra com o Live Server (http://) para o player do YouTube funcionar.");
  }
}

/* ---------- Inicialização ---------- */

document.addEventListener("DOMContentLoaded", function () {
  montarCatalogo();
  configurarTelaDePerfis();
  configurarCabecalho();
  configurarSomDoTreiler();
  configurarMinhaLista();
  configurarBusca();
  configurarFileiras();
  configurarTrailer();
  configurarCadastro();
  avisarSobreLiveServer();
});
