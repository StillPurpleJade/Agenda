// --- Navigazione tab ---
const appHeader = document.querySelector('.app-header');
const TEMA_STORAGE_KEY = 'oreLavoroTema';
const btnTema = document.getElementById('btn-tema');
const iconaTema = document.getElementById('icona-tema');
const logoApp = document.getElementById('logo-app');
const metaTema = document.querySelector('meta[name="theme-color"]');

function aggiornaTema(tema) {
  const temaChiaro = tema === 'light';
  document.body.classList.toggle('light-mode', temaChiaro);
  iconaTema.src = temaChiaro ? 'assets/icons/Light.png' : 'assets/icons/Dark.png';
  logoApp.src = temaChiaro ? 'assets/icons/logobianco.png' : 'assets/icons/logonero.png';
  btnTema.setAttribute('aria-label', `Attiva modalità ${temaChiaro ? 'scura' : 'chiara'}`);
  btnTema.title = `Attiva modalità ${temaChiaro ? 'scura' : 'chiara'}`;
  metaTema.content = temaChiaro ? '#f5f2fa' : '#000000';
}

let temaCorrente = 'dark';
try {
  if (localStorage.getItem(TEMA_STORAGE_KEY) === 'light') temaCorrente = 'light';
} catch (error) {
  console.error('Impossibile leggere il tema salvato:', error);
}
aggiornaTema(temaCorrente);
btnTema.addEventListener('click', () => {
  temaCorrente = temaCorrente === 'light' ? 'dark' : 'light';
  aggiornaTema(temaCorrente);
  try {
    localStorage.setItem(TEMA_STORAGE_KEY, temaCorrente);
  } catch (error) {
    console.error('Impossibile salvare il tema:', error);
    window.alert('Il tema è stato cambiato, ma non è stato possibile salvarlo su questo dispositivo.');
  }
});

function aggiornaIconeTab() {
  document.querySelectorAll('.tab').forEach(tab => {
    const icona = tab.querySelector('img');
    icona.src = tab.classList.contains('active') ? icona.dataset.iconOn : icona.dataset.iconOff;
  });
}

document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    salvaModificheDipendentiAperte();
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.page').forEach(s => s.hidden = true);
    document.getElementById(btn.dataset.tab).hidden = false;
    appHeader.dataset.tab = btn.dataset.tab;
    document.body.dataset.tab = btn.dataset.tab;
    aggiornaIconeTab();
    if (btn.dataset.tab === 'riepilogo') {
      aggiornaRiepilogo();
      requestAnimationFrame(animaTabellaRiepilogo);
    }
    if (btn.dataset.tab === 'dipendenti' || btn.dataset.tab === 'agenda') {
      requestAnimationFrame(() => {
        document.querySelectorAll(`#${btn.dataset.tab} .dip-row`).forEach(allineaTotaliTurni);
        animaRigheTab(btn.dataset.tab);
      });
    }
  });
});
aggiornaIconeTab();

function animaRigaEntrata(row, indice = 0) {
  row.style.setProperty('--ritardo-riga', `${Math.min(indice * 55, 550)}ms`);
  row.classList.remove('riga-ingresso');
  void row.offsetWidth;
  row.classList.add('riga-ingresso');
}

function animaRigheTab(nomeTab) {
  const contenitore = document.querySelector(`#${nomeTab} tbody`);
  if (!contenitore) return;
  contenitore.querySelectorAll('.dip-row').forEach((row, indice) => {
    row.querySelectorAll('.turno-entrata').forEach(turno => {
      turno.classList.remove('turno-entrata');
    });
    animaRigaEntrata(row, indice);
    row.querySelectorAll('.turno').forEach((turno, indiceTurno) => {
      turno.style.setProperty('--ritardo-turno', `${Math.min(indiceTurno * 65, 130)}ms`);
      turno.classList.remove('turno-ingresso-tab');
      void turno.offsetWidth;
      turno.classList.add('turno-ingresso-tab');
    });
  });
}

function animaTabellaRiepilogo() {
  document.querySelectorAll('#riepilogo-head tr, #riepilogo-body tr').forEach((riga, indice) => {
    riga.querySelectorAll('th, td').forEach(cella => {
      cella.style.setProperty('--ritardo-riga', `${Math.min(indice * 55, 550)}ms`);
      cella.classList.remove('riepilogo-cella-ingresso');
      void cella.offsetWidth;
      cella.classList.add('riepilogo-cella-ingresso');
    });
  });
}

// --- Dipendenti ---
const dipBody = document.getElementById('dip-body');
const btnAggiungi = document.getElementById('btn-aggiungi');
const selettoreOrdinamento = document.getElementById('selettore-ordinamento');
const btnSalvaOrdine = document.getElementById('btn-salva-ordine');
let modificaOrdineAttiva = false;
const selettoreGiorno = document.getElementById('selettore-giorno');
const popupCopiaGiorni = document.getElementById('popup-copia-giorni');
const btnApriCopiaGiorni = document.getElementById('btn-apri-copia-giorni');
const btnChiudiCopiaGiorni = document.getElementById('btn-chiudi-copia-giorni');
const btnApplicaGiorniSelezionati = document.getElementById('btn-applica-giorni-selezionati');
const btnApplicaTuttiGiorni = document.getElementById('btn-applica-tutti-giorni');
const btnApplicaPopupTuttiGiorni = document.getElementById('btn-applica-popup-tutti-giorni');
const titoloCopiaGiorni = document.getElementById('titolo-copia-giorni');
let eliminazioniTurnoInAttesa = [];
const GIORNI_SETTIMANA = [
  'lunedi',
  'martedi',
  'mercoledi',
  'giovedi',
  'venerdi',
  'sabato',
  'domenica'
];
const selectAnimati = new WeakMap();
const agendaBody = document.getElementById('agenda-body');
function allineaTotaliTurni(riga) {
  const turni = [...riga.querySelectorAll('.cell-orari .turno')];
  const totali = riga.querySelector('.cell-tot .totali-valori');
  if (!totali || turni.length !== totali.children.length) return;
  const altezze = turni.map(turno => turno.offsetHeight);
  if (altezze.some(altezza => altezza === 0)) return;
  totali.style.gridTemplateRows = altezze.map(altezza => `${altezza}px`).join(' ');
}

const osservatoreAltezzeTurniAgenda = new ResizeObserver(eventi => {
  const righe = new Set(eventi.map(evento => evento.target.closest('.dip-row')).filter(Boolean));
  righe.forEach(allineaTotaliTurni);
});
const agendaSelettoreOrdinamento = document.getElementById('agenda-selettore-ordinamento');
const agendaBtnCompletaGiorno = document.getElementById('agenda-btn-completa-giorno');
const agendaSelettoreData = document.getElementById('agenda-selettore-data');
const agendaDataVisibile = document.getElementById('agenda-data-visibile');
const agendaAvvisoGiorni = document.getElementById('agenda-avviso-giorni');
const agendaGiornoPrecedente = document.getElementById('agenda-giorno-precedente');
const agendaGiornoSuccessivo = document.getElementById('agenda-giorno-successivo');
const riepilogoMese = document.getElementById('riepilogo-mese');
const riepilogoMeseNome = document.getElementById('riepilogo-mese-nome');

function inizializzaSelettoreAnimato(select) {
  const etichetta = select.getAttribute('aria-label') ||
    document.querySelector(`label[for="${select.id}"]`)?.textContent.trim() ||
    "Seleziona un'opzione";
  const wrapper = document.createElement('div');
  wrapper.className = 'select-animato';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'select-animato-trigger';
  trigger.id = `${select.id}-trigger`;
  trigger.setAttribute('role', 'combobox');
  trigger.setAttribute('aria-label', etichetta);
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  const menu = document.createElement('div');
  menu.className = 'select-animato-menu';
  menu.id = `${select.id}-menu`;
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-label', etichetta);
  menu.hidden = true;

  const opzioni = [...select.options].map((opzione, indice) => {
    const pulsante = document.createElement('button');
    pulsante.type = 'button';
    pulsante.className = 'select-animato-opzione';
    pulsante.textContent = opzione.textContent;
    pulsante.setAttribute('role', 'option');
    pulsante.dataset.valore = opzione.value;
    pulsante.style.setProperty('--indice-opzione', indice);
    pulsante.addEventListener('click', () => {
      select.value = opzione.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      chiudiMenu(true);
    });
    menu.appendChild(pulsante);
    return pulsante;
  });

  const aggiornaSelezione = () => {
    const opzioneSelezionata = select.options[select.selectedIndex];
    trigger.textContent = opzioneSelezionata?.textContent || '';
    opzioni.forEach(opzione => {
      opzione.setAttribute(
        'aria-selected',
        String(opzione.dataset.valore === select.value)
      );
    });
  };
  const chiudiMenu = (riportaFocus = false) => {
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (riportaFocus) trigger.focus();
  };
  const apriMenu = () => {
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    menu.classList.remove('menu-in-apertura');
    void menu.offsetWidth;
    menu.classList.add('menu-in-apertura');
  };

  trigger.setAttribute('aria-controls', menu.id);
  trigger.addEventListener('click', () => {
    if (menu.hidden) apriMenu();
    else chiudiMenu();
  });
  trigger.addEventListener('keydown', evento => {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      apriMenu();
      const indice = Math.max(0, select.selectedIndex);
      opzioni[evento.key === 'ArrowDown' ? indice : Math.max(0, indice - 1)]?.focus();
    }
  });
  menu.addEventListener('keydown', evento => {
    const indice = opzioni.indexOf(document.activeElement);
    if (evento.key === 'Escape') {
      evento.preventDefault();
      chiudiMenu(true);
    } else if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      const direzione = evento.key === 'ArrowDown' ? 1 : -1;
      opzioni[Math.min(opzioni.length - 1, Math.max(0, indice + direzione))]?.focus();
    } else if (evento.key === 'Home' || evento.key === 'End') {
      evento.preventDefault();
      opzioni[evento.key === 'Home' ? 0 : opzioni.length - 1]?.focus();
    }
  });

  select.hidden = true;
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');
  document.querySelector(`label[for="${select.id}"]`)?.setAttribute('for', trigger.id);
  select.before(wrapper);
  wrapper.append(select, trigger, menu);
  select.addEventListener('change', aggiornaSelezione);
  selectAnimati.set(select, aggiornaSelezione);
  aggiornaSelezione();
}

function aggiornaSelettoreAnimato(select) {
  selectAnimati.get(select)?.();
}

function chiudiSelettoriAnimatiFuori(evento) {
  document.querySelectorAll('.select-animato-menu:not([hidden])').forEach(menu => {
    if (!menu.parentElement.contains(evento.target)) {
      menu.hidden = true;
      menu.parentElement.querySelector('.select-animato-trigger')
        .setAttribute('aria-expanded', 'false');
    }
  });
}
const riepilogoMeseVisibile = document.getElementById('riepilogo-mese-visibile');
const riepilogoStampaTitolo = document.getElementById('riepilogo-stampa-titolo');
const riepilogoGiorniNonCompletati = document.getElementById('riepilogo-giorni-non-completati');
const riepilogo = document.getElementById('riepilogo');
const riepilogoMesePrecedente = document.getElementById('riepilogo-mese-precedente');
const riepilogoMeseSuccessivo = document.getElementById('riepilogo-mese-successivo');
const riepilogoHead = document.getElementById('riepilogo-head');
const riepilogoBody = document.getElementById('riepilogo-body');
const riepilogoNote = document.getElementById('riepilogo-note');
const riepilogoTabellaScroll = document.querySelector('.riepilogo-tabella-scroll');
const riepilogoScrollFisso = document.querySelector('.riepilogo-scroll-fisso');
const riepilogoScrollFissoContenuto = document.querySelector('.riepilogo-scroll-fisso-contenuto');
const popupAssenza = document.getElementById('popup-assenza');
const motivazioneAssenza = document.getElementById('motivazione-assenza');
const listaSuggerimenti = document.getElementById('lista-suggerimenti');
const popupNota = document.getElementById('popup-nota');
const titoloPopupNota = document.getElementById('popup-nota-titolo');
const notaTesto = document.getElementById('nota-testo');
const btnAggiungiSuggerimentoNota = document.getElementById('btn-aggiungi-suggerimento-nota');
const nuovoSuggerimentoNotaArea = document.getElementById('nuovo-suggerimento-nota-area');
const nuovoSuggerimentoNota = document.getElementById('nuovo-suggerimento-nota');
const btnSalvaSuggerimentoNota = document.getElementById('btn-salva-suggerimento-nota');
const listaSuggerimentiNote = document.getElementById('lista-suggerimenti-note');
const btnAnnullaNota = document.getElementById('btn-annulla-nota');
const btnSalvaNota = document.getElementById('btn-salva-nota');
const btnNotaGiorno = document.getElementById('btn-nota-giorno');
const btnAggiungiSuggerimento = document.getElementById('btn-aggiungi-suggerimento');
const nuovoSuggerimentoArea = document.getElementById('nuovo-suggerimento-area');
const nuovoSuggerimento = document.getElementById('nuovo-suggerimento');
const btnSalvaSuggerimento = document.getElementById('btn-salva-suggerimento');
const btnAnnullaAssenza = document.getElementById('btn-annulla-assenza');
const btnSalvaAssenza = document.getElementById('btn-salva-assenza');
const popupDettaglioAssenza = document.getElementById('popup-dettaglio-assenza');
const dettaglioAssenzaTesto = document.getElementById('dettaglio-assenza-testo');
const btnChiudiDettaglioAssenza = document.getElementById('btn-chiudi-dettaglio-assenza');
const btnEsportaMese = document.getElementById('btn-esporta-mese');
const btnImportaMese = document.getElementById('btn-importa-mese');
const btnStampaMese = document.getElementById('btn-stampa-mese');
const riepilogoAnteprima = document.getElementById('riepilogo-anteprima');
const riepilogoAnteprimaTitolo = document.getElementById('riepilogo-anteprima-titolo');
const riepilogoAnteprimaDocumento = document.getElementById('riepilogo-anteprima-documento');
const riepilogoDocumentoInquadratura = document.querySelector('.riepilogo-documento-inquadratura');
const btnScaricaRiepilogoPdf = document.getElementById('btn-scarica-riepilogo-pdf');
const btnStampaRiepilogo = document.getElementById('btn-stampa-riepilogo');
const btnChiudiRiepilogoAnteprima = document.getElementById('btn-chiudi-riepilogo-anteprima');

let sincronizzaScorrimentoRiepilogo = false;
let caricamentoInCorso = false;

function aggiornaBarraScorrimentoRiepilogo() {
  riepilogoScrollFissoContenuto.style.width = `${riepilogoTabellaScroll.scrollWidth}px`;
  riepilogoScrollFisso.scrollLeft = riepilogoTabellaScroll.scrollLeft;
}

riepilogoTabellaScroll.addEventListener('scroll', () => {
  if (sincronizzaScorrimentoRiepilogo) return;
  sincronizzaScorrimentoRiepilogo = true;
  riepilogoScrollFisso.scrollLeft = riepilogoTabellaScroll.scrollLeft;
  sincronizzaScorrimentoRiepilogo = false;
});

riepilogoScrollFisso.addEventListener('scroll', () => {
  if (sincronizzaScorrimentoRiepilogo) return;
  sincronizzaScorrimentoRiepilogo = true;
  riepilogoTabellaScroll.scrollLeft = riepilogoScrollFisso.scrollLeft;
  sincronizzaScorrimentoRiepilogo = false;
});

window.addEventListener('resize', aggiornaBarraScorrimentoRiepilogo);
const fileImportaMese = document.getElementById('file-importa-mese');
const STORAGE_KEY = 'ore-lavoro-dipendenti';
const ORDER_KEY = 'ore-lavoro-ordinamento';
const CUSTOM_ORDER_KEY = 'ore-lavoro-ordine-personalizzato';
const DAY_KEY = 'ore-lavoro-giorno';
const AGENDA_DATE_KEY = 'ore-lavoro-data-agenda';
const COMPLETED_DAYS_KEY = 'agenda-giorni-completati';
const DAILY_NOTES_KEY = 'ore-lavoro-note-giornaliere';
const NOTE_SUGGESTIONS_KEY = 'ore-lavoro-suggerimenti-note';
let prossimoId = 1;
let ordinePersonalizzato = [];
let popupAssenzaContesto = null;
let popupNotaContesto = null;
let suggerimentiAssenza = [];
let suggerimentiNote = [];
let noteGiornaliere = {};
let giorniCompletati = new Set();
const SUGGESTIONS_KEY = 'workhour-suggerimenti-assenza';

try {
  const giorniCompletatiSalvati = JSON.parse(localStorage.getItem(COMPLETED_DAYS_KEY) || '[]');
  if (Array.isArray(giorniCompletatiSalvati)) {
    giorniCompletati = new Set(giorniCompletatiSalvati.filter(data => /^\d{4}-\d{2}-\d{2}$/.test(data)));
  }
} catch (error) {
  console.error('Impossibile caricare i giorni completati:', error);
}

try {
  const suggerimentiSalvati = JSON.parse(localStorage.getItem(SUGGESTIONS_KEY) || '[]');
  if (Array.isArray(suggerimentiSalvati)) suggerimentiAssenza = suggerimentiSalvati.filter(Boolean);
} catch (error) {
  console.error('Impossibile caricare i suggerimenti assenza:', error);
}

try {
  const noteSalvate = JSON.parse(localStorage.getItem(DAILY_NOTES_KEY) || '{}');
  if (noteSalvate && typeof noteSalvate === 'object' && !Array.isArray(noteSalvate)) {
    noteGiornaliere = Object.fromEntries(Object.entries(noteSalvate).filter(([data, testo]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(data) && typeof testo === 'string'));
  }
} catch (error) {
  console.error('Impossibile caricare le note giornaliere:', error);
}

try {
  const suggerimentiNoteSalvati = JSON.parse(localStorage.getItem(NOTE_SUGGESTIONS_KEY) || '[]');
  if (Array.isArray(suggerimentiNoteSalvati)) suggerimentiNote = suggerimentiNoteSalvati.filter(Boolean);
} catch (error) {
  console.error('Impossibile caricare i suggerimenti delle note:', error);
}

function salvaSuggerimentiAssenza() {
  localStorage.setItem(SUGGESTIONS_KEY, JSON.stringify(suggerimentiAssenza));
}

function salvaSuggerimentiNote() {
  localStorage.setItem(NOTE_SUGGESTIONS_KEY, JSON.stringify(suggerimentiNote));
}

function salvaNoteGiornaliere() {
  try {
    localStorage.setItem(DAILY_NOTES_KEY, JSON.stringify(noteGiornaliere));
    return true;
  } catch (error) {
    console.error('Impossibile salvare le note giornaliere:', error);
    window.alert('La nota non è stata salvata su questo dispositivo.');
    return false;
  }
}

function renderSuggerimentiAssenza() {
  listaSuggerimenti.innerHTML = '';
  suggerimentiAssenza.forEach(suggerimento => {
    const elemento = document.createElement('div');
    elemento.className = 'suggerimento-assenza';
    const usa = document.createElement('button');
    usa.type = 'button';
    usa.className = 'suggerimento-testo';
    usa.textContent = suggerimento;
    usa.addEventListener('click', () => {
      motivazioneAssenza.value = suggerimento;
      salvaAssenzaDaPopup();
    });
    const elimina = document.createElement('button');
    elimina.type = 'button';
    elimina.className = 'suggerimento-elimina';
    elimina.textContent = '×';
    elimina.title = 'Elimina suggerimento';
    elimina.addEventListener('click', () => {
      if (!window.confirm(`Sei sicuro di voler eliminare il suggerimento "${suggerimento}"?`)) return;
      suggerimentiAssenza = suggerimentiAssenza.filter(voce => voce !== suggerimento);
      salvaSuggerimentiAssenza();
      renderSuggerimentiAssenza();
    });
    elemento.append(usa, elimina);
    listaSuggerimenti.appendChild(elemento);
  });
}

function apriPopupAssenza(row, data, indice, valoreEsistente = {}) {
  popupAssenzaContesto = { row, data, indice };
  motivazioneAssenza.value = valoreEsistente.motivazione || '';
  renderSuggerimentiAssenza();
  popupAssenza.hidden = false;
  motivazioneAssenza.focus();
}

function chiudiPopupAssenza() {
  popupAssenza.hidden = true;
  popupAssenzaContesto = null;
}

function salvaAssenzaDaPopup() {
  if (!popupAssenzaContesto) return;
  const { row, data, indice } = popupAssenzaContesto;
  const assenze = row._dati.assenze[data] || (row._dati.assenze[data] = {});
  assenze[indice] = { motivazione: motivazioneAssenza.value.trim(), attiva: true };
  salvaDipendenti(false);
  aggiornaAgenda();
  const rigaAgenda = [...agendaBody.querySelectorAll('.dip-row')]
    .find(riga => riga.dataset.id === row.dataset.id);
  const turnoAssente = rigaAgenda?.querySelectorAll('.turno')[indice];
  if (turnoAssente) {
    turnoAssente.classList.remove('turno-assenza-animazione');
    void turnoAssente.offsetWidth;
    turnoAssente.classList.add('turno-assenza-animazione');
    turnoAssente.addEventListener('animationend', () => {
      turnoAssente.classList.remove('turno-assenza-animazione');
    }, { once: true });
  }
  aggiornaRiepilogo();
  chiudiPopupAssenza();
}

function renderSuggerimentiNote() {
  listaSuggerimentiNote.innerHTML = '';
  suggerimentiNote.forEach(suggerimento => {
    const elemento = document.createElement('div');
    elemento.className = 'suggerimento-assenza';
    const usa = document.createElement('button');
    usa.type = 'button';
    usa.className = 'suggerimento-testo';
    usa.textContent = suggerimento;
    usa.addEventListener('click', () => {
      notaTesto.value = suggerimento;
      notaTesto.focus();
    });
    const elimina = document.createElement('button');
    elimina.type = 'button';
    elimina.className = 'suggerimento-elimina';
    elimina.textContent = '×';
    elimina.title = 'Elimina suggerimento';
    elimina.setAttribute('aria-label', `Elimina suggerimento ${suggerimento}`);
    elimina.addEventListener('click', () => {
      if (!window.confirm(`Sei sicuro di voler eliminare il suggerimento "${suggerimento}"?`)) return;
      suggerimentiNote = suggerimentiNote.filter(voce => voce !== suggerimento);
      salvaSuggerimentiNote();
      renderSuggerimentiNote();
    });
    elemento.append(usa, elimina);
    listaSuggerimentiNote.appendChild(elemento);
  });
}

function apriPopupNota(row, data) {
  popupNotaContesto = { row, data };
  const [, mese, giorno] = data.split('-');
  const dataFormattata = `${giorno}/${mese}`;
  if (row) {
    titoloPopupNota.textContent = `Nota - ${row._dati.nome || 'Dipendente'} - ${dataFormattata}`;
    notaTesto.value = row._dati.note?.[data] || '';
  } else {
    titoloPopupNota.textContent = `Nota del giorno - ${dataFormattata}`;
    notaTesto.value = noteGiornaliere[data] || '';
  }
  nuovoSuggerimentoNotaArea.hidden = true;
  nuovoSuggerimentoNota.value = '';
  renderSuggerimentiNote();
  popupNota.hidden = false;
  notaTesto.focus();
}

function chiudiPopupNota() {
  popupNota.hidden = true;
  popupNotaContesto = null;
}

function salvaNotaDaPopup() {
  if (!popupNotaContesto) return;
  const { row, data } = popupNotaContesto;
  const testo = notaTesto.value.trim();
  if (row) {
    row._dati.note = row._dati.note || {};
    if (testo) row._dati.note[data] = testo;
    else delete row._dati.note[data];
    if (!salvaDipendenti(false)) {
      window.alert('La nota non è stata salvata su questo dispositivo.');
      return;
    }
    aggiornaAgenda();
  } else {
    if (testo) noteGiornaliere[data] = testo;
    else delete noteGiornaliere[data];
    if (!salvaNoteGiornaliere()) return;
    aggiornaAgenda();
    aggiornaRiepilogo();
  }
  chiudiPopupNota();
}

btnAggiungiSuggerimentoNota.addEventListener('click', () => {
  nuovoSuggerimentoNotaArea.hidden = false;
  nuovoSuggerimentoNota.focus();
});

btnSalvaSuggerimentoNota.addEventListener('click', () => {
  const testo = nuovoSuggerimentoNota.value.trim();
  if (!testo) {
    nuovoSuggerimentoNota.focus();
    return;
  }
  if (!suggerimentiNote.includes(testo)) {
    suggerimentiNote.push(testo);
    salvaSuggerimentiNote();
    renderSuggerimentiNote();
  }
  notaTesto.value = testo;
  nuovoSuggerimentoNota.value = '';
  nuovoSuggerimentoNotaArea.hidden = true;
  notaTesto.focus();
});

nuovoSuggerimentoNota.addEventListener('keydown', evento => {
  if (evento.key === 'Enter') {
    evento.preventDefault();
    btnSalvaSuggerimentoNota.click();
  }
});

btnAnnullaNota.addEventListener('click', chiudiPopupNota);
btnSalvaNota.addEventListener('click', salvaNotaDaPopup);
btnNotaGiorno.addEventListener('click', () => apriPopupNota(null, getDataAgenda()));

function mostraMotivazioneAssenza(row, data, motivazione) {
  const [, mese, giorno] = data.split('-');
  const nome = row._dati.nome || 'Dipendente';
  const dataFormattata = `${giorno}/${mese}`;
  dettaglioAssenzaTesto.innerHTML = '';
  const nomeElemento = document.createElement('span');
  nomeElemento.className = 'dettaglio-assenza-nome';
  nomeElemento.textContent = nome;
  const dataElemento = document.createElement('strong');
  dataElemento.textContent = dataFormattata;
  const motivazioneElemento = document.createElement('strong');
  motivazioneElemento.className = 'dettaglio-assenza-motivazione';
  motivazioneElemento.textContent = motivazione || 'motivazione non specificata';
  dettaglioAssenzaTesto.append(
    nomeElemento,
    ' si è assentato il ',
    dataElemento,
    ' per ',
    motivazioneElemento,
    '.'
  );
  popupDettaglioAssenza.hidden = false;
}

function aggiornaDatiDaImportazione(datiImportati) {
  const mese = datiImportati.mese;
  if (!/^\d{4}-\d{2}$/.test(mese) || !Array.isArray(datiImportati.dipendenti)) {
    throw new Error('File mese non valido.');
  }
  datiImportati.dipendenti.forEach(importato => {
    let row = [...dipBody.querySelectorAll('.dip-row')].find(elemento =>
      elemento.dataset.id === importato.id || elemento._dati.nome === importato.nome
    );
    if (!row) {
      aggiungiDipendente(importato);
      row = [...dipBody.querySelectorAll('.dip-row')].find(elemento =>
        elemento.dataset.id === importato.id
      );
    }
    if (!row) return;
    row._dati.nome = importato.nome || row._dati.nome;
    row._dati.turni = Array.isArray(importato.turni) && importato.turni.length
      ? importato.turni
      : row._dati.turni;
    row._dati.giorni = importato.giorni && typeof importato.giorni === 'object'
      ? importato.giorni
      : row._dati.giorni;
    row._dati.agenda = { ...row._dati.agenda, ...(importato.agenda || {}) };
    row._dati.assenze = { ...row._dati.assenze, ...(importato.assenze || {}) };
    const noteImportate = importato.note && typeof importato.note === 'object' && !Array.isArray(importato.note)
      ? Object.fromEntries(Object.entries(importato.note).filter(([data, testo]) =>
        data.startsWith(`${mese}-`) && /^\d{4}-\d{2}-\d{2}$/.test(data) && typeof testo === 'string'))
      : {};
    row._dati.note = { ...row._dati.note, ...noteImportate };
    row._dati.inizializzato = importato.inizializzato !== false;
  });
  if (Array.isArray(datiImportati.suggerimenti)) {
    suggerimentiAssenza = [...new Set([...suggerimentiAssenza, ...datiImportati.suggerimenti])];
    salvaSuggerimentiAssenza();
  }
  if (Array.isArray(datiImportati.suggerimentiNote)) {
    suggerimentiNote = [...new Set([...suggerimentiNote, ...datiImportati.suggerimentiNote])];
    salvaSuggerimentiNote();
  }
  if (datiImportati.noteGiornaliere && typeof datiImportati.noteGiornaliere === 'object' &&
    !Array.isArray(datiImportati.noteGiornaliere)) {
    const noteImportate = Object.fromEntries(Object.entries(datiImportati.noteGiornaliere).filter(([data, testo]) =>
      data.startsWith(`${mese}-`) && /^\d{4}-\d{2}-\d{2}$/.test(data) && typeof testo === 'string'));
    noteGiornaliere = { ...noteGiornaliere, ...noteImportate };
    salvaNoteGiornaliere();
  }
  if (Array.isArray(datiImportati.giorniCompletati)) {
    datiImportati.giorniCompletati
      .filter(data => typeof data === 'string' && data.startsWith(`${mese}-`) && /^\d{4}-\d{2}-\d{2}$/.test(data))
      .forEach(data => giorniCompletati.add(data));
    salvaGiorniCompletati();
  }
  riepilogoMese.value = mese;
  aggiornaMeseRiepilogoVisibile();
  salvaDipendenti();
  window.location.reload();
}

function esportaMese() {
  const mese = riepilogoMese.value;
  const dipendenti = [...dipBody.querySelectorAll('.dip-row')].map(row => ({
    id: row._dati.id || row.dataset.id,
    nome: row._dati.nome,
    turni: row._dati.turni,
    giorni: row._dati.giorni,
    agenda: Object.fromEntries(Object.entries(row._dati.agenda).filter(([data]) => data.startsWith(`${mese}-`))),
    assenze: Object.fromEntries(Object.entries(row._dati.assenze).filter(([data]) => data.startsWith(`${mese}-`))),
    note: Object.fromEntries(Object.entries(row._dati.note).filter(([data]) => data.startsWith(`${mese}-`)))
  }));
  const file = new Blob([JSON.stringify({
    formato: 'agenda-mese',
    versione: 3,
    mese,
    dipendenti,
    noteGiornaliere: Object.fromEntries(Object.entries(noteGiornaliere)
      .filter(([data]) => data.startsWith(`${mese}-`))),
    giorniCompletati: [...giorniCompletati].filter(data => data.startsWith(`${mese}-`)),
    suggerimenti: suggerimentiAssenza,
    suggerimentiNote
  }, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = `agenda-${mese}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function dataDaMese(mese, giorno) {
  return `${mese}-${String(giorno).padStart(2, '0')}`;
}

function raccogliNoteMese(mese) {
  const note = [];
  const righeDipendenti = [...dipBody.querySelectorAll('.dip-row')];
  const ordineDipendenti = new Map(righeDipendenti.map((row, indice) => [row.dataset.id, indice]));
  Object.entries(noteGiornaliere).forEach(([data, testo]) => {
    if (data.startsWith(`${mese}-`) && typeof testo === 'string' && testo.trim()) {
      note.push({ data, testo: testo.trim(), generale: true });
    }
  });
  righeDipendenti.forEach(row => {
    Object.entries(row._dati.note || {}).forEach(([data, testo]) => {
      if (data.startsWith(`${mese}-`) && typeof testo === 'string' && testo.trim()) {
        note.push({
          data,
          nome: row._dati.nome || 'Dipendente',
          testo: testo.trim(),
          generale: false,
          ordine: ordineDipendenti.get(row.dataset.id)
        });
      }
    });
  });
  return note.sort((a, b) => a.data.localeCompare(b.data) ||
    Number(b.generale) - Number(a.generale) ||
    (a.ordine ?? -1) - (b.ordine ?? -1));
}

function creaContenutoNote(note) {
  const titolo = document.createElement('h2');
  titolo.textContent = 'Note';
  const elenco = document.createElement('ul');
  note.forEach(nota => {
    const elemento = document.createElement('li');
    const giorno = Number(nota.data.slice(-2));
    elemento.textContent = nota.generale
      ? `${giorno} - ${nota.testo}`
      : `${giorno} - ${nota.nome} - ${nota.testo}`;
    elenco.appendChild(elemento);
  });
  return [titolo, elenco];
}

function minutiAgenda(row, data) {
  return differenzeTurniAgenda(row, data).reduce((totale, differenza) => totale + differenza.minuti, 0);
}

function assenzaAttiva(assenza) {
  return Boolean(assenza) && assenza.attiva !== false;
}

function differenzeTurniAgenda(row, data) {
  const turni = getTurniAgenda(row, data);
  const giorno = getGiornoSettimana(data);
  const base = row._dati.giorni[giorno] || row._dati.turni;
  const assenze = row._dati.assenze[data] || {};
  return turni.map((turno, indice) => ({
    minuti: assenzaAttiva(assenze[indice])
      ? -getMinutiTurni(base.slice(indice, indice + 1))
      : getMinutiTurni([turno]) - getMinutiTurni(base.slice(indice, indice + 1)),
    assente: assenzaAttiva(assenze[indice])
  }));
}

function formattaDifferenza(minuti) {
  if (minuti === 0) return '';
  const segno = minuti > 0 ? '+' : '-';
  return `${segno}${formattaDurata(Math.abs(minuti))}`;
}

function aggiornaMeseRiepilogoVisibile() {
  const [anno, mese] = riepilogoMese.value.split('-');
  riepilogoMeseVisibile.value = anno && mese ? `${mese} ${anno}` : '';
  riepilogoMeseNome.textContent = anno && mese
    ? new Intl.DateTimeFormat('it-IT', { month: 'long' }).format(new Date(Number(anno), Number(mese) - 1, 1)).toLocaleUpperCase('it-IT')
    : '';
}

function impostaNomeSuRighe(elemento, nome, abbrevia = false) {
  const testo = (nome || 'Nome...').trim();
  if (abbrevia) {
    const righeNome = testo.split(/\s+/).map(parola => {
      const caratteriParola = Array.from(parola);
      let lettere = 0;
      let fine = caratteriParola.length;
      for (let indice = 0; indice < caratteriParola.length; indice += 1) {
        if (!/\p{L}/u.test(caratteriParola[indice])) continue;
        lettere += 1;
        if (lettere === 10 && caratteriParola.slice(indice + 1).some(carattere => /\p{L}/u.test(carattere))) {
          fine = indice + 1;
          break;
        }
      }
      return `${caratteriParola.slice(0, fine).join('')}${fine < caratteriParola.length ? '.' : ''}`;
    });
    elemento.replaceChildren();
    righeNome.forEach((testoRiga, indice) => {
      if (indice > 0) elemento.appendChild(document.createElement('br'));
      elemento.appendChild(document.createTextNode(testoRiga));
    });
    return;
  }

  const righe = [];
  let riga = '';
  let numeroLettere = 0;
  const caratteri = Array.from(testo);
  caratteri.forEach((carattere, indice) => {
    if (/\s/.test(carattere)) {
      if (riga) righe.push(riga.trim());
      riga = '';
      numeroLettere = 0;
      return;
    }

    riga += carattere;
    if (/\p{L}/u.test(carattere)) numeroLettere += 1;

    if (numeroLettere === 10) {
      const continuaParola = caratteri[indice + 1] && !/\s/.test(caratteri[indice + 1]);
      righe.push(`${riga.trim()}${continuaParola ? '-' : ''}`);
      riga = '';
      numeroLettere = 0;
    }
  });
  if (riga.trim()) righe.push(riga.trim());

  if (righe.length < 2) {
    elemento.textContent = testo;
    return;
  }
  elemento.replaceChildren();
  righe.forEach((testoRiga, indice) => {
    if (indice > 0) elemento.appendChild(document.createElement('br'));
    elemento.appendChild(document.createTextNode(testoRiga));
  });
}

function aggiornaRiepilogo() {
  if (!riepilogoMese || !riepilogoMese.value) return;
  riepilogoTabellaScroll.classList.remove('riepilogo-pronto');
  aggiornaMeseRiepilogoVisibile();
  aggiornaAvvisoRiepilogoGiorniNonCompletati();
  const [anno, mese] = riepilogoMese.value.split('-').map(Number);
  const meseStampabile = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' })
    .format(new Date(anno, mese - 1, 1));
  riepilogoStampaTitolo.textContent = meseStampabile.charAt(0).toLocaleUpperCase('it-IT') +
    meseStampabile.slice(1);
  const giorniNelMese = new Date(anno, mese, 0).getDate();
  riepilogoHead.innerHTML = '';
  riepilogoBody.innerHTML = '';

  const intestazione = document.createElement('tr');
  const nomeHeader = document.createElement('th');
  nomeHeader.textContent = 'NOMI';
  nomeHeader.className = 'riepilogo-nome-fisso';
  intestazione.appendChild(nomeHeader);
  for (let giorno = 1; giorno <= giorniNelMese; giorno += 1) {
    const th = document.createElement('th');
    th.textContent = String(giorno);
    const data = dataDaMese(riepilogoMese.value, giorno);
    th.dataset.data = data;
    if (noteGiornaliere[data]) {
      const indicatore = document.createElement('sup');
      indicatore.className = 'riepilogo-nota-marker';
      indicatore.textContent = '*';
      indicatore.title = 'Modifica la nota generale del giorno';
      indicatore.tabIndex = 0;
      indicatore.setAttribute('role', 'button');
      indicatore.addEventListener('click', evento => {
        evento.stopPropagation();
        apriPopupNota(null, data);
      });
      indicatore.addEventListener('keydown', evento => {
        if (evento.key === 'Enter' || evento.key === ' ') {
          evento.preventDefault();
          apriPopupNota(null, data);
        }
      });
      th.appendChild(indicatore);
    }
    if (!giorniCompletati.has(data) && data <= getDataOggi()) {
      th.classList.add('riepilogo-giorno-da-completare');
    }
    intestazione.appendChild(th);
  }
  const totaleHeader = document.createElement('th');
  totaleHeader.textContent = 'TOTALE';
  totaleHeader.className = 'riepilogo-totale-fisso';
  const separatoreTotaleHeader = document.createElement('th');
  separatoreTotaleHeader.className = 'riepilogo-separatore-totale';
  separatoreTotaleHeader.setAttribute('aria-hidden', 'true');
  intestazione.append(separatoreTotaleHeader, totaleHeader);
  riepilogoHead.appendChild(intestazione);

  dipBody.querySelectorAll('.dip-row').forEach(row => {
    const tr = document.createElement('tr');
    const nome = document.createElement('td');
    nome.className = 'riepilogo-nome-fisso';
    const nomeDipendente = row._dati.nome || 'Nome...';
    nome.setAttribute('aria-label', nomeDipendente);
    impostaNomeSuRighe(nome, nomeDipendente, true);
    tr.appendChild(nome);
    const totaliPerTurno = [];
    for (let giorno = 1; giorno <= giorniNelMese; giorno += 1) {
      const data = dataDaMese(riepilogoMese.value, giorno);
      const differenze = differenzeTurniAgenda(row, data);
      const td = document.createElement('td');
      differenze.forEach(({ minuti, assente }, indiceTurno) => {
        if (totaliPerTurno[indiceTurno] === undefined) totaliPerTurno[indiceTurno] = 0;
        if (assente) {
          const valore = document.createElement('span');
          valore.className = 'riepilogo-valore riepilogo-assenza';
          valore.textContent = '/';
          valore.title = 'Visualizza motivazione assenza';
          valore.tabIndex = 0;
          valore.addEventListener('click', () => {
            mostraMotivazioneAssenza(row, data, row._dati.assenze[data][indiceTurno].motivazione);
          });
          td.appendChild(valore);
          return;
        }
        totaliPerTurno[indiceTurno] += minuti;
        const valore = document.createElement('span');
        valore.className = 'riepilogo-valore';
        if (minuti < 0) valore.classList.add('totale-negativo');
        if (minuti > 0) valore.classList.add('totale-positivo');
        valore.textContent = minuti === 0 ? '0' : `${minuti > 0 ? '+' : ''}${minuti}`;
        td.appendChild(valore);
      });
      if (row._dati.note?.[data]) {
        td.classList.add('riepilogo-cella-con-nota');
        const indicatore = document.createElement('sup');
        indicatore.className = 'riepilogo-nota-marker';
        indicatore.textContent = '*';
        indicatore.title = `Modifica la nota di ${row._dati.nome || 'dipendente'} per il giorno ${giorno}`;
        indicatore.tabIndex = 0;
        indicatore.setAttribute('role', 'button');
        indicatore.addEventListener('click', evento => {
          evento.stopPropagation();
          apriPopupNota(row, data);
        });
        indicatore.addEventListener('keydown', evento => {
          if (evento.key === 'Enter' || evento.key === ' ') {
            evento.preventDefault();
            apriPopupNota(row, data);
          }
        });
        td.appendChild(indicatore);
      }
      tr.appendChild(td);
    }
    const totaleCell = document.createElement('td');
    totaleCell.className = 'riepilogo-totale-fisso';
    totaliPerTurno.forEach(totale => {
      const valore = document.createElement('span');
      valore.className = 'riepilogo-valore';
      if (totale < 0) valore.classList.add('totale-negativo');
      valore.textContent = totale === 0 ? '0' : formattaDifferenza(totale);
      totaleCell.appendChild(valore);
    });
    if (totaliPerTurno.length === 0) {
      const valore = document.createElement('span');
      valore.className = 'riepilogo-valore';
      valore.textContent = '0';
      totaleCell.appendChild(valore);
    }
    const separatoreTotale = document.createElement('td');
    separatoreTotale.className = 'riepilogo-separatore-totale';
    separatoreTotale.setAttribute('aria-hidden', 'true');
    tr.append(separatoreTotale, totaleCell);
    riepilogoBody.appendChild(tr);
  });
  const note = raccogliNoteMese(riepilogoMese.value);
  riepilogoNote.replaceChildren();
  riepilogoNote.hidden = note.length === 0;
  if (note.length > 0) riepilogoNote.append(...creaContenutoNote(note));
  riepilogoTabellaScroll.classList.add('riepilogo-pronto');
  portaRiepilogoAlGiornoOggi();
  aggiornaBarraScorrimentoRiepilogo();
}

function apriAnteprimaRiepilogo() {
  aggiornaRiepilogo();
  riepilogoAnteprimaTitolo.textContent = riepilogoStampaTitolo.textContent;
  const pagina = document.createElement('article');
  pagina.className = 'riepilogo-documento-pagina';
  const titolo = document.createElement('h1');
  titolo.className = 'riepilogo-documento-titolo';
  titolo.textContent = riepilogoStampaTitolo.textContent;
  const tabella = riepilogoTabellaScroll.querySelector('table').cloneNode(true);
  tabella.classList.remove('riepilogo-table');
  tabella.classList.add('riepilogo-documento-tabella');
  pagina.append(titolo, tabella);
  const note = raccogliNoteMese(riepilogoMese.value);
  if (note.length > 0) {
    const noteDocumento = document.createElement('section');
    noteDocumento.className = 'riepilogo-documento-note';
    noteDocumento.append(...creaContenutoNote(note));
    pagina.appendChild(noteDocumento);
  }
  riepilogoDocumentoInquadratura.replaceChildren(pagina);
  riepilogoAnteprima.showModal();
  adattaAnteprimaDocumento();
}

function adattaAnteprimaDocumento() {
  const pagina = riepilogoDocumentoInquadratura.firstElementChild;
  if (!pagina) return;
  pagina.style.transform = 'none';
  const larghezzaPagina = pagina.offsetWidth;
  const larghezzaDisponibile = Math.max(0, riepilogoAnteprimaDocumento.clientWidth - 4);
  const scala = Math.min(1, larghezzaDisponibile / larghezzaPagina);
  pagina.style.transform = `scale(${scala})`;
  riepilogoDocumentoInquadratura.style.width = `${larghezzaPagina * scala}px`;
  riepilogoDocumentoInquadratura.style.height = `${pagina.offsetHeight * scala}px`;
}

const osservatoreAnteprimaRiepilogo = new ResizeObserver(adattaAnteprimaDocumento);
osservatoreAnteprimaRiepilogo.observe(riepilogoAnteprimaDocumento);

function stampaRiepilogo() {
  const titoloOriginale = document.title;
  document.title = `Riepilogo ${riepilogoStampaTitolo.textContent}`;
  window.addEventListener('afterprint', () => {
    document.title = titoloOriginale;
  }, { once: true });
  window.print();
}

function codificaTestoPdf(testo) {
  const mappaWinAnsi = new Map([
    [0x20ac, 0x80], [0x201a, 0x82], [0x0192, 0x83], [0x201e, 0x84],
    [0x2026, 0x85], [0x2020, 0x86], [0x2021, 0x87], [0x02c6, 0x88],
    [0x2030, 0x89], [0x0160, 0x8a], [0x2039, 0x8b], [0x0152, 0x8c],
    [0x017d, 0x8e], [0x2018, 0x91], [0x2019, 0x92], [0x201c, 0x93],
    [0x201d, 0x94], [0x2022, 0x95], [0x2013, 0x96], [0x2014, 0x97],
    [0x02dc, 0x98], [0x2122, 0x99], [0x0161, 0x9a], [0x203a, 0x9b],
    [0x0153, 0x9c], [0x017e, 0x9e], [0x0178, 0x9f]
  ]);
  return [...testo].map(carattere => {
    const codice = carattere.codePointAt(0);
    const byte = mappaWinAnsi.get(codice) ?? (codice <= 0xff ? codice : 0x3f);
    return byte.toString(16).padStart(2, '0');
  }).join('').toUpperCase();
}

function preparaRighePdf(tabella) {
  return [...tabella.rows].map(riga => [...riga.cells].map(cella => {
    const valori = [...cella.querySelectorAll('.riepilogo-valore')].map(valore => valore.textContent.trim());
    const testo = valori.length > 0 ? valori : [cella.innerText.trim()];
    return testo.filter(Boolean);
  }));
}

function creaPdfRiepilogo() {
  const tabella = riepilogoDocumentoInquadratura.querySelector('.riepilogo-documento-tabella');
  if (!tabella) throw new Error('Documento di riepilogo non disponibile per il PDF.');
  const indicatori = [...tabella.rows].map(riga => [...riga.cells].map(cella =>
    Boolean(cella.querySelector('.riepilogo-nota-marker'))
  ));
  const righe = preparaRighePdf(tabella);
  const intestazione = righe.shift();
  const indicatoriIntestazione = indicatori.shift();
  const numeroGiorni = intestazione.filter((_, indice) =>
    tabella.rows[0].cells[indice]?.dataset.data
  ).length;
  const larghezzaPagina = 297;
  const altezzaPagina = 210;
  const margine = 5;
  const larghezzaTabella = larghezzaPagina - margine * 2;
  const larghezzaNome = 30;
  const larghezzaSeparatore = 3;
  const larghezzaTotale = 20;
  const larghezzaGiorno = (larghezzaTabella - larghezzaNome - larghezzaSeparatore - larghezzaTotale) /
    Math.max(numeroGiorni, 1);
  const larghezze = [larghezzaNome, ...Array(numeroGiorni).fill(larghezzaGiorno), larghezzaSeparatore, larghezzaTotale];
  const fattore = 72 / 25.4;
  const altezzaUsabile = altezzaPagina - margine * 2;
  const titolo = riepilogoStampaTitolo.textContent;
  const fontSize = 5.5;
  const altezzaRigaIntestazione = 7;
  const altezzaLinea = 2.8;
  const spaziaturaTesto = 1.4;
  const comandiPagine = [];
  let comandi = [];
  let inizioRiga = margine + 11;

  const disegnaTesto = (testo, x, alto, larghezza, font = fontSize) => {
    const limite = Math.max(1, Math.floor((larghezza * fattore - 2) / (font * 0.53)));
    const testoAdattato = [...testo].slice(0, limite).join('');
    if (!testoAdattato) return;
    const xPt = (x + 0.8) * fattore;
    const baseline = altezzaPagina * fattore - alto * fattore - font * 0.32;
    comandi.push(`BT /F1 ${font} Tf ${xPt.toFixed(2)} ${baseline.toFixed(2)} Td <${codificaTestoPdf(testoAdattato)}> Tj ET`);
  };

  const disegnaRiga = (celle, alto, intestazioneRiga = false, indicatoriRiga = []) => {
    let x = margine;
    celle.forEach((righeCella, indice) => {
      const larghezza = larghezze[indice] || 0;
      const xPt = x * fattore;
      const yPt = altezzaPagina * fattore - (inizioRiga + alto) * fattore;
      const larghezzaPt = larghezza * fattore;
      const altezzaPt = alto * fattore;
      if (larghezza > 0 && indice !== numeroGiorni + 1) {
        comandi.push(`${xPt.toFixed(2)} ${yPt.toFixed(2)} ${larghezzaPt.toFixed(2)} ${altezzaPt.toFixed(2)} re S`);
      }
      if (larghezza > 0 && righeCella.length > 0) {
        const linee = righeCella.slice(0, Math.max(1, Math.floor((alto - spaziaturaTesto) / altezzaLinea)));
        const altezzaTesto = linee.length * altezzaLinea;
        const primoAlto = inizioRiga + (alto - altezzaTesto) / 2 + altezzaLinea / 2;
        linee.forEach((linea, indiceLinea) => {
          disegnaTesto(linea, x, primoAlto + indiceLinea * altezzaLinea, larghezza, intestazioneRiga ? 5 : fontSize);
        });
      }
      if (indicatoriRiga[indice] && larghezza > 0) {
        disegnaTesto('*', x + larghezza - 6, inizioRiga + 1.5, 5.6, 6);
      }
      x += larghezza;
    });
    inizioRiga += alto;
  };

  const aggiungiIntestazionePagina = () => {
    comandi = [];
    inizioRiga = margine + 10;
    disegnaTesto(titolo, margine, margine + 2, larghezzaTabella, 14);
    disegnaRiga(intestazione, altezzaRigaIntestazione, true, indicatoriIntestazione);
  };

  aggiungiIntestazionePagina();
  righe.forEach((celle, indiceRiga) => {
    const celleAvvolte = celle.map((valori, indice) => {
      const larghezza = larghezze[indice] || 0;
      const limite = Math.max(1, Math.floor((larghezza * fattore - 2) / (fontSize * 0.53)));
      return valori.flatMap(valore => {
        if (indice !== 0 || [...valore].length <= limite) return [valore];
        const parole = valore.split(/\s+/);
        const linee = [];
        let linea = '';
        parole.forEach(parola => {
          const candidata = linea ? `${linea} ${parola}` : parola;
          if (candidata.length > limite && linea) {
            linee.push(linea);
            linea = parola;
          } else {
            linea = candidata;
          }
        });
        if (linea) linee.push(linea);
        return linee;
      });
    });
    const altezza = Math.max(6, Math.max(...celleAvvolte.map(linee => linee.length)) * altezzaLinea + spaziaturaTesto);
    if (inizioRiga + altezza > altezzaUsabile + margine) {
      comandiPagine.push(comandi.join('\n'));
      aggiungiIntestazionePagina();
    }
    disegnaRiga(celleAvvolte, altezza, false, indicatori[indiceRiga]);
  });
  const noteDocumento = raccogliNoteMese(riepilogoMese.value).map(nota => {
    const giorno = Number(nota.data.slice(-2));
    return nota.generale
      ? `${giorno} - ${nota.testo}`
      : `${giorno} - ${nota.nome} - ${nota.testo}`;
  });
  if (noteDocumento.length > 0) {
    if (inizioRiga + 7 > altezzaUsabile + margine) {
      comandiPagine.push(comandi.join('\n'));
      aggiungiIntestazionePagina();
    }
    inizioRiga += 3;
    disegnaTesto('NOTE', margine, inizioRiga, larghezzaTabella, 7);
    inizioRiga += 4;
    const testoNote = noteDocumento.join(' | ');
    const limiteNota = Math.max(1, Math.floor((larghezzaTabella * fattore - 2) / (fontSize * 0.53)));
    const linee = [];
    let linea = '';
    testoNote.split(/\s+/).forEach(parola => {
      let restante = parola;
      while (restante.length > limiteNota) {
        if (linea) {
          linee.push(linea);
          linea = '';
        }
        linee.push(restante.slice(0, limiteNota));
        restante = restante.slice(limiteNota);
      }
      const candidata = linea ? `${linea} ${restante}` : restante;
      if (candidata.length > limiteNota && linea) {
        linee.push(linea);
        linea = restante;
      } else {
        linea = candidata;
      }
    });
    if (linea) linee.push(linea);
    linee.forEach(testoRiga => {
      if (inizioRiga + altezzaLinea > altezzaUsabile + margine) {
        comandiPagine.push(comandi.join('\n'));
        aggiungiIntestazionePagina();
        inizioRiga += 2;
      }
      disegnaTesto(testoRiga, margine, inizioRiga, larghezzaTabella);
      inizioRiga += altezzaLinea + 0.4;
    });
  }
  comandiPagine.push(comandi.join('\n'));

  const oggetti = [];
  const aggiungiOggetto = contenuto => {
    oggetti.push(contenuto);
    return oggetti.length;
  };
  const riferimentiPagine = comandiPagine.map((_, indice) => `${4 + indice * 2} 0 R`).join(' ');
  aggiungiOggetto('<< /Type /Catalog /Pages 2 0 R >>');
  aggiungiOggetto(`<< /Type /Pages /Kids [${riferimentiPagine}] /Count ${comandiPagine.length} >>`);
  aggiungiOggetto('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');

  comandiPagine.forEach(contenuto => {
    const contenutoId = oggetti.length + 2;
    aggiungiOggetto(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${(larghezzaPagina * fattore).toFixed(2)} ${(altezzaPagina * fattore).toFixed(2)}] /Rotate 0 /Resources << /Font << /F1 3 0 R >> >> /Contents ${contenutoId} 0 R >>`);
    aggiungiOggetto(`<< /Length ${contenuto.length} >>\nstream\n${contenuto}\nendstream`);
  });

  let documento = '%PDF-1.4\n';
  const offset = [0];
  oggetti.forEach((oggetto, indice) => {
    offset.push(documento.length);
    documento += `${indice + 1} 0 obj\n${oggetto}\nendobj\n`;
  });
  const posizioneXref = documento.length;
  documento += `xref\n0 ${oggetti.length + 1}\n0000000000 65535 f \n`;
  offset.slice(1).forEach(valore => {
    documento += `${String(valore).padStart(10, '0')} 00000 n \n`;
  });
  documento += `trailer\n<< /Size ${oggetti.length + 1} /Root 1 0 R >>\nstartxref\n${posizioneXref}\n%%EOF`;
  return new Blob([documento], { type: 'application/pdf' });
}

function scaricaRiepilogoPdf() {
  try {
    const pdf = creaPdfRiepilogo();
    const url = URL.createObjectURL(pdf);
    const link = document.createElement('a');
    const [anno, mese] = riepilogoMese.value.split('-');
    link.href = url;
    link.download = `Riepilogo-${anno}-${mese}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    console.error('Impossibile creare il PDF del riepilogo:', error);
    window.alert('Non è stato possibile creare il PDF del riepilogo.');
  }
}

// Calcola ore da "HH:MM" a minuti
function parseOra(str) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(str);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h * 60 + m;
}

function leggiTurni(row) {
  return [...row.querySelectorAll('.turno')].map(turno => {
    const inputs = turno.querySelectorAll('input');
    return { inizio: inputs[0].value, fine: inputs[1].value };
  });
}

function haOrari(turni) {
  return turni.some(turno => parseOra(turno.inizio) !== null && parseOra(turno.fine) !== null);
}

function aggiornaDatiRiga(row) {
  const turni = leggiTurni(row);
  if (!row._dati.inizializzato && haOrari(turni)) {
    row._dati.turni = turni;
    row._dati.inizializzato = true;
  } else if (row._dati.inizializzato) {
    row._dati.giorni[selettoreGiorno.value] = turni;
    sincronizzaTurniAgenda(row);
  }
  salvaDipendenti();
}

function copiaTurni(turni) {
  return turni.map(turno => ({ inizio: turno.inizio || '', fine: turno.fine || '' }));
}

function sincronizzaTurniAgenda(row) {
  Object.keys(row._dati.agenda).forEach(data => {
    const giorno = getGiornoSettimana(data);
    const base = row._dati.giorni[giorno] || row._dati.turni;
    const agendaTurni = row._dati.agenda[data];
    if (agendaTurni.length < base.length) {
      row._dati.agenda[data] = [
        ...agendaTurni,
        ...copiaTurni(base.slice(agendaTurni.length))
      ];
    }
  });
}

function aggiornaStatoControlliCopia() {
  const turniSelezionati = dipBody.querySelectorAll('.selezione-turno:checked').length;
  const giorniSelezionati = document.querySelectorAll('.giorno-destinazione input:checked').length;
  const eliminazioneInAttesa = eliminazioniTurnoInAttesa.length > 0;
  const selezioneAttiva = turniSelezionati > 0 || eliminazioneInAttesa;
  btnApriCopiaGiorni.disabled = !selezioneAttiva;
  btnApplicaGiorniSelezionati.disabled = !selezioneAttiva || giorniSelezionati === 0;
  btnApplicaTuttiGiorni.disabled = !selezioneAttiva;
  btnApplicaPopupTuttiGiorni.disabled = !selezioneAttiva;
  titoloCopiaGiorni.textContent = eliminazioneInAttesa
    ? 'Scegli i giorni per eliminare il turno'
    : 'Giorni destinazione';
  btnApplicaGiorniSelezionati.textContent = eliminazioneInAttesa
    ? 'Conferma eliminazione'
    : 'Conferma copia';
  btnApriCopiaGiorni.textContent = eliminazioneInAttesa
    ? 'Scegli giorni eliminazione'
    : 'Applica selezionati';
}

function impostaSelezioneTurno(row, indice, selezionato) {
  if (selezionato) row._turniSelezionati.add(indice);
  else row._turniSelezionati.delete(indice);
  aggiornaColoriGiorniCopia();
  aggiornaStatoControlliCopia();
}

function deselezionaTurniPerCopia() {
  dipBody.querySelectorAll('.dip-row').forEach(row => {
    row._turniSelezionati.clear();
    row.querySelectorAll('.selezione-turno').forEach(checkbox => {
      checkbox.checked = false;
    });
  });
  aggiornaStatoControlliCopia();
  aggiornaColoriGiorniCopia();
}

function riordinaAssenzeDopoEliminazione(row, giorno, indice) {
  Object.entries(row._dati.assenze).forEach(([data, assenze]) => {
    if (getGiornoSettimana(data) !== giorno) return;
    delete assenze[indice];
    Object.keys(assenze)
      .map(Number)
      .filter(posizione => posizione > indice)
      .sort((a, b) => a - b)
      .forEach(posizione => {
        assenze[posizione - 1] = assenze[posizione];
        delete assenze[posizione];
      });
  });
}

function eliminaTurnoGiorno(row, giorno, indice) {
  if (indice === 0) return false;
  const turni = copiaTurni(row._dati.giorni[giorno] || row._dati.turni);
  let eliminato = false;
  if (indice < turni.length) {
    turni.splice(indice, 1);
    row._dati.giorni[giorno] = turni;
    eliminato = true;
  }

  Object.entries(row._dati.agenda).forEach(([data, turniAgenda]) => {
    if (getGiornoSettimana(data) !== giorno || indice >= turniAgenda.length) return;
    turniAgenda.splice(indice, 1);
    eliminato = true;
  });
  if (eliminato) riordinaAssenzeDopoEliminazione(row, giorno, indice);
  return eliminato;
}

function apriCopiaGiorni() {
  if (btnApriCopiaGiorni.disabled) return;
  popupCopiaGiorni.hidden = false;
  aggiornaStatoControlliCopia();
  popupCopiaGiorni.querySelector('.giorno-destinazione input').focus();
}

function chiudiCopiaGiorni() {
  popupCopiaGiorni.hidden = true;
  eliminazioniTurnoInAttesa = [];
  popupCopiaGiorni.querySelectorAll('.giorno-destinazione input').forEach(checkbox => {
    checkbox.checked = false;
  });
  aggiornaStatoControlliCopia();
}

function aggiornaColoriGiorniCopia() {
  const conteggi = new Map();
  const coloriGruppiSimili = ['#cb78ff', '#7020c8', '#a020f0', '#5e35b1', '#b12ad4', '#c026d3'];
  const righe = [...dipBody.querySelectorAll('.dip-row')];
  const righeSelezionate = righe.filter(row => row._turniSelezionati.size > 0);
  const righeConsiderate = righeSelezionate.length === 1 ? righeSelezionate : (
    righeSelezionate.length > 1 ? righeSelezionate : righe
  );
  const firme = GIORNI_SETTIMANA.map(giorno => {
    const firma = JSON.stringify(righeConsiderate.map(row => {
      const turni = row._dati.giorni[giorno] || row._dati.turni;
      const indiciTurni = row._turniSelezionati.size > 0
        ? [...row._turniSelezionati].sort((a, b) => a - b)
        : turni.map((_, indice) => indice);
      return indiciTurni.map(indice => {
        const turno = turni[indice];
        return turno ? [turno.inizio || '', turno.fine || ''] : ['', ''];
      });
    }));
    conteggi.set(firma, (conteggi.get(firma) || 0) + 1);
    return firma;
  });

  const firmaPrincipale = firme.reduce((principale, firma) =>
    conteggi.get(firma) > conteggi.get(principale) ? firma : principale
  );
  const distanzaOrari = (firma, riferimento) => {
    const turniPerGiorno = JSON.parse(firma);
    const turniRiferimento = JSON.parse(riferimento);
    let distanzaTotale = 0;
    let confronti = 0;
    turniPerGiorno.forEach((turni, indiceRiga) => {
      const turniBase = turniRiferimento[indiceRiga] || [];
      const numeroTurni = Math.max(turni.length, turniBase.length);
      for (let indiceTurno = 0; indiceTurno < numeroTurni; indiceTurno += 1) {
        const turno = turni[indiceTurno] || {};
        const turnoBase = turniBase[indiceTurno] || {};
        [0, 1].forEach(limite => {
          const minuti = parseOra(turno[limite]);
          const minutiBase = parseOra(turnoBase[limite]);
          if (minuti === null && minutiBase === null) return;
          distanzaTotale += minuti === null || minutiBase === null
            ? 24 * 60
            : Math.abs(minuti - minutiBase);
          confronti += 1;
        });
      }
    });
    return confronti > 0 ? distanzaTotale / confronti : 0;
  };
  const gruppiSimili = [...new Set(firme.filter(firma =>
    firma !== firmaPrincipale && conteggi.get(firma) > 1
  ))]
    .map(firma => ({ firma, distanza: distanzaOrari(firma, firmaPrincipale) }))
    .sort((a, b) => a.distanza - b.distanza);
  for (let inizio = 0; inizio < gruppiSimili.length;) {
    let fine = inizio + 1;
    while (fine < gruppiSimili.length && gruppiSimili[fine].distanza === gruppiSimili[inizio].distanza) {
      fine += 1;
    }
    for (let indice = fine - 1; indice > inizio; indice -= 1) {
      const casuale = inizio + Math.floor(Math.random() * (indice - inizio + 1));
      [gruppiSimili[indice], gruppiSimili[casuale]] = [gruppiSimili[casuale], gruppiSimili[indice]];
    }
    inizio = fine;
  }
  const coloriPerFirma = new Map(gruppiSimili.map(({ firma }, indice) => [
    firma,
    coloriGruppiSimili[Math.min(indice, coloriGruppiSimili.length - 1)]
  ]));
  const selettoriGiorno = [
    ...document.querySelectorAll('.giorno-destinazione, .giorni-sorgente-pulsanti button')
  ];
  selettoriGiorno.forEach(selettore => {
    const giorno = selettore.dataset.giorno || selettore.value;
    const firma = firme[GIORNI_SETTIMANA.indexOf(giorno)];
    selettore.classList.toggle('giorno-sorgente', giorno === selettoreGiorno.value);
    selettore.classList.toggle('programmazione-minoritaria',
      firma !== firmaPrincipale && conteggi.get(firma) > 1);
    selettore.classList.toggle('programmazione-unica',
      firma !== firmaPrincipale && conteggi.get(firma) === 1);
    const coloreGruppo = coloriPerFirma.get(firma);
    if (coloreGruppo) {
      selettore.style.setProperty('--colore-programmazione', coloreGruppo);
    } else {
      selettore.style.removeProperty('--colore-programmazione');
    }
    if (selettore.matches('.giorni-sorgente-pulsanti button')) {
      selettore.setAttribute('aria-pressed', String(giorno === selettoreGiorno.value));
    }
  });
}

function applicaCopiaGiorni(giorniDestinazione) {
  if (eliminazioniTurnoInAttesa.length > 0) {
    eliminazioniTurnoInAttesa.forEach(({ row, indice, giornoSorgente }) => {
      if (!row.isConnected) return;
      const giorniDaEliminare = [...new Set([giornoSorgente, ...giorniDestinazione])];
      giorniDaEliminare.forEach(giorno => {
        eliminaTurnoGiorno(row, giorno, indice);
      });
      sincronizzaTurniAgenda(row);
    });
    eliminazioniTurnoInAttesa = [];
    deselezionaTurniPerCopia();
    aggiornaGiorno();
    chiudiCopiaGiorni();
    return;
  }

  const dipendentiSelezionati = [...dipBody.querySelectorAll('.dip-row')]
    .map(row => ({
      row,
      indiciTurni: [...row._turniSelezionati]
    }))
    .filter(({ indiciTurni }) => indiciTurni.length > 0);
  if (dipendentiSelezionati.length === 0 || giorniDestinazione.length === 0) return;

  const giornoSorgente = selettoreGiorno.value;
  dipendentiSelezionati.forEach(({ row, indiciTurni }) => {
    const turniSorgente = row._dati.giorni[giornoSorgente] || row._dati.turni;
    giorniDestinazione.forEach(giorno => {
      const turniDestinazione = copiaTurni(
        row._dati.giorni[giorno] || row._dati.turni
      );
      indiciTurni.forEach(indice => {
        if (!turniSorgente[indice]) return;
        while (turniDestinazione.length <= indice) turniDestinazione.push({});
        turniDestinazione[indice] = { ...turniSorgente[indice] };
      });
      row._dati.giorni[giorno] = turniDestinazione;
    });
    sincronizzaTurniAgenda(row);
  });

  deselezionaTurniPerCopia();
  aggiornaColoriGiorniCopia();
  aggiornaGiorno();
}

// Calcola differenza in minuti
function calcolaTotTurno(inputInizio, inputFine) {
  const inizio = parseOra(inputInizio.value);
  const fine = parseOra(inputFine.value);
  if (inizio === null || fine === null || fine === inizio) return 0;

  return fine < inizio ? fine + 24 * 60 - inizio : fine - inizio;
}

function aggiornaGiorno() {
  const giorno = selettoreGiorno.value;
  dipBody.querySelectorAll('.dip-row').forEach(row => {
    const turni = row._dati.giorni[giorno] || row._dati.turni;
    const tdOrari = row.querySelector('.cell-orari');
    tdOrari.querySelectorAll('.turno').forEach(turno => turno.remove());
    turni.forEach((turno, indice) => tdOrari.appendChild(creaTurno(
      row,
      turno,
      indice > 0,
      turni.length === 1 && indice === 0,
      indice
    )));
    aggiornaTotali(row);
    tdOrari.querySelectorAll('.turno').forEach(turno => {
      osservatoreAltezzeTurniAgenda.observe(turno);
    });
    const modificabile = row.dataset.modifica === 'true';
    tdOrari.querySelectorAll('input:not(.selezione-turno)').forEach(input => {
      input.disabled = !modificabile;
    });
    const selezioniTurno = row._turniSelezionati;
    [...selezioniTurno].forEach(indice => {
      if (indice >= turni.length) selezioniTurno.delete(indice);
    });
    tdOrari.querySelectorAll('.selezione-turno').forEach((checkbox, indice) => {
      checkbox.checked = selezioniTurno.has(indice);
    });
  });
  aggiornaStatoControlliCopia();
  localStorage.setItem(DAY_KEY, giorno);
  salvaDipendenti();
}

function formattaDurata(minuti) {
  if (minuti <= 0) return '';
  const ore = Math.floor(minuti / 60);
  const minutiRimanenti = String(minuti % 60).padStart(2, '0');
  return `${ore}:${minutiRimanenti}`;
}

function formattaInputOra(input) {
  const valorePrecedente = input.value;
  const selezioneInizio = input.selectionStart;
  const selezioneFine = input.selectionEnd;
  const direzioneSelezione = input.selectionDirection;
  const contaCifrePrima = posizione => valorePrecedente
    .slice(0, posizione)
    .replace(/\D/g, '')
    .length;
  const mappaPosizione = numeroCifre => {
    let posizione = 0;
    let cifreTrovate = 0;
    while (posizione < input.value.length && cifreTrovate < numeroCifre) {
      if (/\d/.test(input.value[posizione])) cifreTrovate += 1;
      posizione += 1;
    }
    if (cifreTrovate === numeroCifre && input.value[posizione] === ':') posizione += 1;
    return posizione;
  };

  let cifre = input.value.replace(/\D/g, '').slice(0, 5);
  if (cifre.length === 2 && Number(cifre) > 23) {
    cifre = `0${cifre}`;
  }
  if (cifre.length >= 4 && Number(cifre.slice(0, 2)) > 23) {
    cifre = `0${cifre.slice(0, 3)}`;
  }
  if (cifre.length >= 4) {
    let ore = Number(cifre.slice(0, 2));
    const minuti = Number(cifre.slice(2));
    if (minuti > 59) {
      ore = (ore + Math.floor(minuti / 60)) % 24;
      cifre = `${String(ore).padStart(2, '0')}${String(minuti % 60).padStart(2, '0')}`;
    }
  }
  const valoreFormattato = cifre.length > 2 ? `${cifre.slice(0, 2)}:${cifre.slice(2)}` : cifre;
  if (valoreFormattato === valorePrecedente) return;

  const cifrePrimaInizio = selezioneInizio === null ? null : contaCifrePrima(selezioneInizio);
  const cifrePrimaFine = selezioneFine === null ? null : contaCifrePrima(selezioneFine);
  input.value = valoreFormattato;
  if (cifrePrimaInizio !== null && cifrePrimaFine !== null) {
    input.setSelectionRange(
      mappaPosizione(cifrePrimaInizio),
      mappaPosizione(cifrePrimaFine),
      direzioneSelezione
    );
  }
}

function leggiCifreOra(input) {
  const [ore = '', minuti = ''] = input.value.split(':');
  return {
    ore: ore.replace(/\D/g, '').slice(0, 2).split(''),
    minuti: minuti.replace(/\D/g, '').slice(0, 2).split('')
  };
}

function slotOraDaPosizione(input, posizione) {
  const separatore = input.value.indexOf(':');
  if (separatore < 0 || posizione <= separatore) {
    return Math.min(input.value.slice(0, posizione).replace(/\D/g, '').length, 2);
  }
  return 2 + Math.min(input.value.slice(separatore + 1, posizione).replace(/\D/g, '').length, 2);
}

function posizioneDaSlotOra(parti, slot) {
  if (slot < 2) return Math.min(slot, parti.ore.length);
  return parti.ore.length + 1 + Math.min(slot - 2, parti.minuti.length);
}

function disegnaOra(input, parti, posizioneCursore) {
  const ore = parti.ore.join('');
  const minuti = parti.minuti.join('');
  input.value = ore || minuti ? `${ore}:${minuti}` : '';
  const posizione = posizioneDaSlotOra(parti, posizioneCursore);
  input.setSelectionRange(posizione, posizione);
}

function modificaOra(input, tipo, testo = '') {
  const parti = leggiCifreOra(input);
  const inizioSelezione = input.selectionStart ?? input.value.length;
  const fineSelezione = input.selectionEnd ?? inizioSelezione;
  const slotIniziale = slotOraDaPosizione(input, inizioSelezione);
  const slotFinale = slotOraDaPosizione(input, fineSelezione);
  let slotCursore = slotIniziale;

  if (tipo === 'inserisci') {
    const cifre = testo.replace(/\D/g, '');
    if (!cifre) return false;
    if (fineSelezione > inizioSelezione) {
      for (let slot = Math.min(slotFinale, 4) - 1; slot >= slotIniziale; slot -= 1) {
        const segmento = slot < 2 ? parti.ore : parti.minuti;
        const indice = slot % 2;
        if (indice < segmento.length) segmento.splice(indice, 1);
      }
    }
    for (const cifra of cifre) {
      if (slotCursore >= 4) break;
      const segmento = slotCursore < 2 ? parti.ore : parti.minuti;
      const indice = slotCursore % 2;
      while (segmento.length < indice) segmento.push('0');
      if (indice < segmento.length) segmento[indice] = cifra;
      else segmento.push(cifra);
      slotCursore += 1;
    }
  } else {
    let slotDaEliminare = slotIniziale;
    if (fineSelezione > inizioSelezione) {
      const selezionati = [];
      for (let slot = slotIniziale; slot < Math.min(slotFinale, 4); slot += 1) {
        selezionati.push(slot);
      }
      if (selezionati.length === 0) return false;
      slotDaEliminare = selezionati[0];
      selezionati.reverse().forEach(slot => {
        const segmento = slot < 2 ? parti.ore : parti.minuti;
        const indice = slot % 2;
        if (indice < segmento.length) segmento.splice(indice, 1);
      });
    } else {
      if (tipo === 'indietro') slotDaEliminare -= 1;
      if (slotDaEliminare < 0 || slotDaEliminare >= 4) return false;
      const segmento = slotDaEliminare < 2 ? parti.ore : parti.minuti;
      const indice = slotDaEliminare % 2;
      if (indice >= segmento.length) return false;
      segmento.splice(indice, 1);
    }
    slotCursore = Math.max(0, slotDaEliminare);
  }

  disegnaOra(input, parti, slotCursore);
  return true;
}

function configuraInputOra(input, aggiornaDati) {
  const applicaModifica = (tipo, testo = '') => {
    if (modificaOra(input, tipo, testo)) aggiornaDati();
  };
  input.addEventListener('keydown', evento => {
    if (evento.key === ' ' || evento.key === ':') {
      if (gestisciSpazioOra(input, evento)) return;
    } else if (/^\d$/.test(evento.key)) {
      evento.preventDefault();
      applicaModifica('inserisci', evento.key);
    } else if (evento.key === 'Backspace' || evento.key === 'Delete') {
      evento.preventDefault();
      applicaModifica(evento.key === 'Backspace' ? 'indietro' : 'avanti');
    }
  });
  input.addEventListener('beforeinput', evento => {
    if (!evento.cancelable || evento.isComposing) return;
    if (evento.inputType === 'insertText' && evento.data && /^\d+$/.test(evento.data)) {
      evento.preventDefault();
      applicaModifica('inserisci', evento.data);
    } else if (evento.inputType === 'insertText' && evento.data === ':') {
      evento.preventDefault();
      gestisciSpazioOra(input, { key: ':', preventDefault: () => {} });
    } else if (evento.inputType === 'deleteContentBackward' || evento.inputType === 'deleteContentForward') {
      evento.preventDefault();
      applicaModifica(evento.inputType === 'deleteContentBackward' ? 'indietro' : 'avanti');
    } else if (evento.inputType === 'insertFromPaste' && evento.dataTransfer) {
      const testo = evento.dataTransfer.getData('text').replace(/\D/g, '');
      if (testo) {
        evento.preventDefault();
        applicaModifica('inserisci', testo);
      }
    }
  });
  input.addEventListener('paste', evento => {
    const testo = evento.clipboardData.getData('text').replace(/\D/g, '');
    if (!testo) return;
    evento.preventDefault();
    applicaModifica('inserisci', testo);
  });
  input.addEventListener('input', () => {
    formattaInputOra(input);
    aggiornaDati();
  });
}

function completaOraInput(input) {
  const valore = input.value.trim();
  if (!valore) return false;

  let completato;
  if (valore.includes(':')) {
    const [ore, minuti = ''] = valore.split(':');
    if (!/^\d{1,2}$/.test(ore) || !/^\d{0,2}$/.test(minuti)) return false;
    completato = `${ore.padStart(2, '0')}:${minuti.padEnd(2, '0') || '00'}`;
  } else {
    const cifre = valore.replace(/\D/g, '');
    if (cifre.length === 0 || cifre.length > 4) return false;
    if (cifre.length <= 2) {
      completato = `${cifre.padStart(2, '0')}:00`;
    } else {
      completato = `${cifre.slice(0, 2)}:${cifre.slice(2).padEnd(2, '0')}`;
    }
  }

  const precedente = input.value;
  input.value = completato;
  formattaInputOra(input);
  return input.value !== precedente;
}

function gestisciSpazioOra(input, evento) {
  if (evento.key !== ' ' && evento.key !== ':') return false;
  evento.preventDefault();
  const parti = leggiCifreOra(input);
  if (parti.ore.length || parti.minuti.length) {
    if (!input.value.includes(':')) input.value = `${parti.ore.join('')}:${parti.minuti.join('')}`;
    const separatore = input.value.indexOf(':');
    const posizione = separatore >= 0 ? separatore + 1 : input.value.length;
    input.setSelectionRange(posizione, posizione);
  }
  return true;
}

// Aggiorna tutti i totali di una riga
function aggiornaTotali(row) {
  const turni = row.querySelectorAll('.turno');
  const totCell = row.querySelector('.totali-valori');
  totCell.innerHTML = '';

  if (turni.length === 0) {
    const span = document.createElement('span');
    span.className = 'tot-valore';
    span.textContent = '0';
    totCell.appendChild(span);
    return;
  }

  turni.forEach(turno => {
    const inputs = turno.querySelectorAll('input');
    const minuti = calcolaTotTurno(inputs[0], inputs[1]);
    const span = document.createElement('span');
    span.className = 'tot-valore';
    span.textContent = minuti > 0 ? formattaDurata(minuti) : '0';
    totCell.appendChild(span);
  });
}

function getMinutiInizio(row) {
  return leggiTurni(row)
    .map(turno => parseOra(turno.inizio))
    .filter(minuti => minuti !== null)
    .sort((a, b) => a - b)[0] ?? Number.MAX_SAFE_INTEGER;
}

function getTotaleMinuti(row) {
  return leggiTurni(row).reduce((totale, turno) => {
    const inizio = parseOra(turno.inizio);
    const fine = parseOra(turno.fine);
    if (inizio === null || fine === null || inizio === fine) return totale;
    return totale + (fine < inizio ? fine + 24 * 60 - inizio : fine - inizio);
  }, 0);
}

function getGiornoSettimana(data) {
  const giorno = new Date(`${data}T12:00:00`).getDay();
  return ['domenica', 'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato'][giorno];
}

function getDataAgenda() {
  return agendaSelettoreData.value;
}

function getDataOggi() {
  const oggi = new Date();
  return `${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, '0')}-${String(oggi.getDate()).padStart(2, '0')}`;
}

function formattaDataAgenda(data) {
  const [anno, mese, giorno] = data.split('-');
  return `${giorno}/${mese}/${anno}`;
}

function getGiorniNonCompletatiDelMese(meseSelezionato) {
  const meseCorrente = getDataOggi().slice(0, 7);
  if (meseSelezionato > meseCorrente) return [];
  const [anno, mese] = meseSelezionato.split('-').map(Number);
  const giorniNelMese = new Date(anno, mese, 0).getDate();
  const giorniDaCompletare = [];
  for (let giorno = 1; giorno <= giorniNelMese; giorno += 1) {
    const data = dataDaMese(meseSelezionato, giorno);
    if (data <= getDataOggi() && !giorniCompletati.has(data)) {
      giorniDaCompletare.push(data);
    }
  }
  return giorniDaCompletare;
}

function getGiorniDaCompletareDelMeseAgenda() {
  const dataSelezionata = getDataAgenda();
  if (!dataSelezionata) return [];
  return getGiorniNonCompletatiDelMese(dataSelezionata.slice(0, 7));
}

function aggiornaAvvisoRiepilogoGiorniNonCompletati() {
  const giorni = getGiorniNonCompletatiDelMese(riepilogoMese.value);
  riepilogoGiorniNonCompletati.hidden = giorni.length === 0;
  if (giorni.length === 0) {
    riepilogoGiorniNonCompletati.textContent = '';
    return;
  }
  const etichettaGiorni = giorni.length === 1 ? 'giorno non completato' : 'giorni non completati';
  const elencoGiorni = giorni.map(data => formattaDataAgenda(data).slice(0, 2)).join(', ');
  riepilogoGiorniNonCompletati.textContent =
    `${giorni.length} ${etichettaGiorni}: ${elencoGiorni}`;
}

function aggiornaDataAgendaVisibile() {
  agendaDataVisibile.value = agendaSelettoreData.value
    ? formattaDataAgenda(agendaSelettoreData.value)
    : '';
  agendaDataVisibile.classList.toggle(
    'agenda-giorno-corrente',
    agendaSelettoreData.value === getDataOggi()
  );
  aggiornaStatoGiornoCompletato();
  aggiornaAvvisoGiorniDaCompletare();
}

function aggiornaAvvisoGiorniDaCompletare() {
  const giorniMancanti = getGiorniDaCompletareDelMeseAgenda();
  agendaAvvisoGiorni.replaceChildren();
  agendaAvvisoGiorni.hidden = giorniMancanti.length === 0;
  const giornoNonCompletato =
    agendaSelettoreData.value <= getDataOggi() && !giorniCompletati.has(agendaSelettoreData.value);
  agendaSelettoreData.classList.toggle('agenda-giorno-non-completato', giornoNonCompletato);
  agendaDataVisibile.classList.toggle('agenda-giorno-non-completato', giornoNonCompletato);
  if (giorniMancanti.length === 0) return;

  agendaAvvisoGiorni.append('! Giorni da completare: ');
  giorniMancanti.forEach((data, indice) => {
    const linkGiorno = document.createElement('button');
    linkGiorno.type = 'button';
    linkGiorno.className = 'agenda-giorno-da-completare';
    const isOggi = data === getDataOggi();
    linkGiorno.textContent = isOggi ? 'oggi' : formattaDataAgenda(data).slice(0, 2);
    linkGiorno.setAttribute('aria-label', isOggi ? 'Apri oggi' : `Apri il ${formattaDataAgenda(data)}`);
    linkGiorno.addEventListener('click', () => impostaDataAgenda(data));
    agendaAvvisoGiorni.append(linkGiorno);
    if (indice < giorniMancanti.length - 1) agendaAvvisoGiorni.append(', ');
  });
}

function impostaDataAgenda(data) {
  agendaSelettoreData.value = data;
  localStorage.setItem(AGENDA_DATE_KEY, data);
  aggiornaDataAgendaVisibile();
  aggiornaAgenda();
}

function spostaDataAgenda(giorni) {
  const [anno, mese, giorno] = getDataAgenda().split('-').map(Number);
  const data = new Date(anno, mese - 1, giorno, 12);
  data.setDate(data.getDate() + giorni);
  impostaDataAgenda([
    data.getFullYear(),
    String(data.getMonth() + 1).padStart(2, '0'),
    String(data.getDate()).padStart(2, '0')
  ].join('-'));
}

function portaRiepilogoAlGiornoOggi() {
  if (riepilogo.hidden) return;
  const intestazioneOggi = riepilogoHead.querySelector(`th[data-data="${getDataOggi()}"]`);
  if (!intestazioneOggi) return;
  requestAnimationFrame(() => {
    const nomeFisso = riepilogoHead.querySelector('.riepilogo-nome-fisso');
    const larghezzaNome = nomeFisso ? nomeFisso.getBoundingClientRect().width : 0;
    const contenitore = riepilogo.querySelector('.riepilogo-tabella-scroll');
    const distanzaDaInizio = intestazioneOggi.getBoundingClientRect().left -
      contenitore.getBoundingClientRect().left + contenitore.scrollLeft;
    contenitore.scrollLeft = Math.max(0, distanzaDaInizio - larghezzaNome - 4);
  });
}

function salvaGiorniCompletati() {
  try {
    localStorage.setItem(COMPLETED_DAYS_KEY, JSON.stringify([...giorniCompletati]));
    return true;
  } catch (error) {
    console.error('Impossibile salvare i giorni completati:', error);
    window.alert('Impossibile salvare lo stato di completamento del giorno su questo dispositivo.');
    return false;
  }
}

function aggiornaStatoGiornoCompletato() {
  const data = getDataAgenda();
  const completato = giorniCompletati.has(data);
  const futuro = data > getDataOggi();
  agendaBtnCompletaGiorno.classList.toggle('giorno-completato', completato);
  agendaBtnCompletaGiorno.replaceChildren(
    document.createTextNode(completato ? 'Giorno completato ' : 'Segna giorno come completato')
  );
  if (completato) {
    const spunta = document.createElement('span');
    spunta.className = 'spunta-completamento';
    spunta.setAttribute('aria-hidden', 'true');
    spunta.textContent = '✓';
    agendaBtnCompletaGiorno.appendChild(spunta);
  }
  agendaBtnCompletaGiorno.disabled = futuro;
}

function celebraGiornoCompletato() {
  agendaBtnCompletaGiorno.querySelector('.effetto-completamento')?.remove();
  agendaBtnCompletaGiorno.classList.remove('giorno-completato-animazione');
  void agendaBtnCompletaGiorno.offsetWidth;
  agendaBtnCompletaGiorno.classList.add('giorno-completato-animazione');
  const particelle = document.createElement('span');
  particelle.className = 'effetto-completamento';
  particelle.setAttribute('aria-hidden', 'true');
  ['✦', '✧', '✦', '✧'].forEach((stella, indice) => {
    const elemento = document.createElement('span');
    elemento.textContent = stella;
    elemento.style.setProperty('--stella-x', `${[18, 38, 66, 84][indice]}%`);
    elemento.style.setProperty('--stella-dx', `${[-15, 13, -13, 15][indice]}px`);
    elemento.style.setProperty('--stella-y', `${indice % 2 === 0 ? -26 : 26}px`);
    particelle.appendChild(elemento);
  });
  agendaBtnCompletaGiorno.appendChild(particelle);
  particelle.addEventListener('animationend', evento => {
    if (evento.target !== particelle) return;
    particelle.remove();
    agendaBtnCompletaGiorno.classList.remove('giorno-completato-animazione');
  });
}

function segnaGiornoCompletato() {
  const data = getDataAgenda();
  if (!data || data > getDataOggi()) return;
  const eraCompletato = giorniCompletati.has(data);
  if (eraCompletato) {
    giorniCompletati.delete(data);
  } else {
    giorniCompletati.add(data);
  }
  if (!salvaGiorniCompletati()) {
    if (eraCompletato) {
      giorniCompletati.add(data);
    } else {
      giorniCompletati.delete(data);
    }
    return;
  }
  aggiornaStatoGiornoCompletato();
  if (!eraCompletato) celebraGiornoCompletato();
  aggiornaAvvisoGiorniDaCompletare();
  aggiornaRiepilogo();
}

function getTurniAgenda(row, data) {
  const giorno = getGiornoSettimana(data);
  const base = row._dati.giorni[giorno] || row._dati.turni;
  const agendaTurni = row._dati.agenda && row._dati.agenda[data];
  if (!agendaTurni) return base;
  return [
    ...agendaTurni,
    ...copiaTurni(base.slice(agendaTurni.length))
  ];
}

function getMinutiTurni(turni) {
  return turni.reduce((totale, turno) => {
    const inizio = parseOra(turno.inizio);
    const fine = parseOra(turno.fine);
    if (inizio === null || fine === null || inizio === fine) return totale;
    return totale + (fine < inizio ? fine + 24 * 60 - inizio : fine - inizio);
  }, 0);
}

function leggiTurniAgenda(container) {
  return [...container.querySelectorAll('.turno')].map(turno => {
    const inputs = turno.querySelectorAll('.orario-input');
    return { inizio: inputs[0].value, fine: inputs[1].value };
  });
}

function aggiornaTurniAgenda(row, container, data) {
  row._dati.agenda[data] = leggiTurniAgenda(container);
  salvaDipendenti(false);
  aggiornaTotaleAgenda(row, container, data);
}

function aggiornaTotaleAgenda(row, container, data) {
  const turniAgenda = leggiTurniAgenda(container);
  const giorno = getGiornoSettimana(data);
  const base = row._dati.giorni[giorno] || row._dati.turni;
  const assenze = row._dati.assenze[data] || {};
  const totaleContenitore = container._totaleCell;
  totaleContenitore.innerHTML = '';
  turniAgenda.forEach((turno, indice) => {
    const valore = document.createElement('span');
    valore.className = 'tot-valore';
    if (assenzaAttiva(assenze[indice])) {
      valore.classList.add('totale-assenza');
      valore.textContent = '/';
    } else {
      const differenza = getMinutiTurni([turno]) - getMinutiTurni(base.slice(indice, indice + 1));
      if (differenza < 0) valore.classList.add('totale-negativo');
      valore.textContent = `${differenza > 0 ? '+' : ''}${differenza}`;
    }
    totaleContenitore.appendChild(valore);
  });
  if (turniAgenda.length === 0) {
    const valore = document.createElement('span');
    valore.className = 'tot-valore';
    valore.textContent = '0';
    totaleContenitore.appendChild(valore);
  }
}

function creaTurnoAgenda(row, turno, container, data, indice, eliminabile = false, aggiungibile = false) {
  const div = document.createElement('div');
  div.className = 'turno';
  const giorno = getGiornoSettimana(data);
  const base = row._dati.giorni[giorno] || row._dati.turni;
  const turnoBase = base[indice] || {};
  const assenza = row._dati.assenze[data] && row._dati.assenze[data][indice];
  const inizio = document.createElement('input');
  inizio.className = 'orario-input turno-inizio';
  inizio.type = 'text';
  inizio.placeholder = 'HH:MM';
  inizio.inputMode = 'numeric';
  inizio.maxLength = 6;
  inizio.value = turno.inizio || (!eliminabile ? turnoBase.inizio || '' : '');
  inizio.setAttribute('aria-label', 'Orario di inizio agenda');
  configuraInputOra(inizio, () => {
    aggiornaTurniAgenda(row, container, data);
  });
  inizio.addEventListener('blur', () => {
    if (!eliminabile && !inizio.value) {
      inizio.value = turnoBase.inizio || '';
      aggiornaTurniAgenda(row, container, data);
    } else if (completaOraInput(inizio)) {
      aggiornaTurniAgenda(row, container, data);
    }
  });
  const separatore = document.createElement('span');
  separatore.className = 'turno-separatore';
  separatore.textContent = '/';
  const fine = document.createElement('input');
  fine.className = 'orario-input turno-fine';
  fine.type = 'text';
  fine.placeholder = 'HH:MM';
  fine.inputMode = 'numeric';
  fine.maxLength = 6;
  fine.value = turno.fine || (!eliminabile ? turnoBase.fine || '' : '');
  fine.setAttribute('aria-label', 'Orario di fine agenda');
  configuraInputOra(fine, () => {
    aggiornaTurniAgenda(row, container, data);
  });
  fine.addEventListener('blur', () => {
    if (!eliminabile && !fine.value) {
      fine.value = turnoBase.fine || '';
      aggiornaTurniAgenda(row, container, data);
    } else if (completaOraInput(fine)) {
      aggiornaTurniAgenda(row, container, data);
    }
  });
  const btnAssente = document.createElement('button');
  btnAssente.type = 'button';
  btnAssente.className = 'btn-assente';
  const immagineAssenza = document.createElement('img');
  immagineAssenza.alt = '';
  btnAssente.appendChild(immagineAssenza);
  const aggiornaIconaAssenza = assente => {
    const etichetta = assente ? 'Segna come presente' : 'Segna come assente';
    immagineAssenza.src = assente ? 'assets/icons/Assente.png' : 'assets/icons/Presente.png';
    btnAssente.title = etichetta;
    btnAssente.setAttribute('aria-label', etichetta);
  };
  aggiornaIconaAssenza(assenzaAttiva(assenza));

  const azioni = document.createElement('div');
  azioni.className = 'turno-azioni';
  const motivazione = document.createElement('span');
  motivazione.className = 'agenda-motivazione-assenza';
  motivazione.textContent = assenza && assenza.motivazione ? assenza.motivazione : '';
  motivazione.hidden = !assenzaAttiva(assenza) || !assenza.motivazione;
  div.classList.toggle('turno-assente', assenzaAttiva(assenza));
  azioni.appendChild(btnAssente);
  btnAssente.addEventListener('click', () => {
    const assenze = row._dati.assenze[data] || (row._dati.assenze[data] = {});
    if (assenzaAttiva(assenze[indice])) {
      assenze[indice].attiva = false;
      div.classList.remove('turno-assente');
      aggiornaIconaAssenza(false);
      motivazione.textContent = '';
      motivazione.hidden = true;
      salvaDipendenti(false);
      aggiornaTotaleAgenda(row, container, data);
    } else {
      apriPopupAssenza(row, data, indice, assenze[indice] || {});
    }
  });
  if (eliminabile) {
    const elimina = document.createElement('button');
    elimina.type = 'button';
    elimina.className = 'btn-elimina-turno';
    const immagineElimina = document.createElement('img');
    immagineElimina.src = 'assets/icons/elimina.png';
    immagineElimina.alt = '';
    elimina.appendChild(immagineElimina);
    elimina.title = 'Elimina turno extra';
    elimina.setAttribute('aria-label', 'Elimina turno extra');
    elimina.addEventListener('click', () => {
      const intervallo = `${inizio.value || 'HH:MM'} - ${fine.value || 'HH:MM'}`;
      if (!window.confirm(`Sei sicuro di voler eliminare il turno ${intervallo}?`)) return;
      div.remove();
      const assenze = row._dati.assenze[data];
      if (assenze) {
        delete assenze[indice];
        Object.keys(assenze)
          .map(Number)
          .filter(posizione => posizione > indice)
          .sort((a, b) => a - b)
          .forEach(posizione => {
            assenze[posizione - 1] = assenze[posizione];
            delete assenze[posizione];
          });
      }
      aggiornaTurniAgenda(row, container, data);
      aggiornaAgenda();
      aggiornaRiepilogo();
    });
    azioni.appendChild(elimina);
  } else if (aggiungibile) {
    const aggiungi = document.createElement('button');
    aggiungi.type = 'button';
    aggiungi.className = 'btn-add-turno';
    const immagineAggiungi = document.createElement('img');
    immagineAggiungi.src = 'assets/icons/+.png';
    immagineAggiungi.alt = '';
    aggiungi.appendChild(immagineAggiungi);
    aggiungi.title = 'Aggiungi secondo turno';
    aggiungi.setAttribute('aria-label', 'Aggiungi secondo turno');
    aggiungi.addEventListener('click', () => {
      if (container.querySelectorAll('.turno').length >= 2) return;
      const indiceNuovoTurno = container.querySelectorAll('.turno').length;
      container.appendChild(creaTurnoAgenda(row, {}, container, data, indiceNuovoTurno, true));
      aggiornaTurniAgenda(row, container, data);
      aggiornaAgenda();
      const rigaAggiornata = [...agendaBody.querySelectorAll('.dip-row')]
        .find(riga => riga.dataset.id === row.dataset.id);
      const turnoAggiunto = rigaAggiornata?.querySelectorAll('.turno')[indiceNuovoTurno];
      if (turnoAggiunto) {
        turnoAggiunto.classList.remove('turno-entrata');
        void turnoAggiunto.offsetWidth;
        turnoAggiunto.classList.add('turno-entrata');
      }
      aggiornaRiepilogo();
    });
    azioni.appendChild(aggiungi);
  }
  if (indice === 0) {
    const btnNota = document.createElement('button');
    btnNota.type = 'button';
    btnNota.className = 'btn-note-turno';
    btnNota.setAttribute('aria-haspopup', 'dialog');
    btnNota.setAttribute('aria-controls', 'popup-nota');
    const notaPresente = Boolean(row._dati.note?.[data]);
    const etichettaNota = notaPresente ? 'Modifica nota' : 'Aggiungi nota';
    btnNota.title = `${etichettaNota} per ${row._dati.nome || 'dipendente'}`;
    btnNota.setAttribute('aria-label', `${etichettaNota} per ${row._dati.nome || 'dipendente'}`);
    const immagineNota = document.createElement('img');
    immagineNota.src = notaPresente ? 'assets/icons/NoteSi.png' : 'assets/icons/Note.png';
    immagineNota.alt = '';
    btnNota.appendChild(immagineNota);
    btnNota.addEventListener('click', () => apriPopupNota(row, data));
    azioni.appendChild(btnNota);
  }
  div.append(inizio, separatore, fine, azioni, motivazione);
  return div;
}

function aggiornaAgenda() {
  osservatoreAltezzeTurniAgenda.disconnect();
  agendaBody.innerHTML = '';
  agendaSelettoreOrdinamento.value = selettoreOrdinamento.value;
  aggiornaSelettoreAnimato(agendaSelettoreOrdinamento);
  const data = getDataAgenda();
  const iconaNotaGiorno = btnNotaGiorno.querySelector('img');
  iconaNotaGiorno.src = noteGiornaliere[data] ? 'assets/icons/NoteSi.png' : 'assets/icons/Note.png';

  dipBody.querySelectorAll('.dip-row').forEach(row => {
    const agendaRow = document.createElement('tr');
    agendaRow.className = 'dip-row';
    agendaRow.dataset.id = row.dataset.id;

    const tdNome = document.createElement('td');
    tdNome.className = 'cell-nome';
    impostaNomeSuRighe(tdNome, row._dati.nome, true);

    const tdOrari = document.createElement('td');
    tdOrari.className = 'cell-orari';
    const turni = getTurniAgenda(row, data);
    const base = row._dati.giorni[getGiornoSettimana(data)] || row._dati.turni;
    turni.forEach((turno, indice) => {
      tdOrari.appendChild(creaTurnoAgenda(
        row,
        turno,
        tdOrari,
        data,
        indice,
        indice >= base.length,
        turni.length === 1 && indice === 0
      ));
    });

    const tdTot = document.createElement('td');
    tdTot.className = 'cell-tot';
    const totaliValori = document.createElement('div');
    totaliValori.className = 'totali-valori';
    tdTot.appendChild(totaliValori);
    tdOrari._totaleCell = totaliValori;
    aggiornaTotaleAgenda(row, tdOrari, data);

    agendaRow.append(tdNome, tdOrari, tdTot);
    agendaBody.appendChild(agendaRow);
    agendaRow.querySelectorAll('.cell-orari .turno').forEach(turno => {
      osservatoreAltezzeTurniAgenda.observe(turno);
    });
  });
  document.querySelector('#agenda .dip-table').classList.add('dati-pronti');
}

function salvaDipendenti(aggiornaVista = true) {
  const dipendenti = [...dipBody.querySelectorAll('.dip-row')].map(row => ({
    id: row.dataset.id,
    nome: row._dati.nome,
    turni: row._dati.turni,
    giorni: row._dati.giorni,
    agenda: row._dati.agenda,
    assenze: row._dati.assenze,
    note: row._dati.note,
    inizializzato: row._dati.inizializzato
  }));

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dipendenti));
    aggiornaColoriGiorniCopia();
    if (aggiornaVista) aggiornaAgenda();
    aggiornaRiepilogo();
    return true;
  } catch (error) {
    console.error('Impossibile salvare i dipendenti:', error);
    return false;
  }
}

// Crea un turno (riga orario)
function creaTurno(row, valori = {}, eliminabile = false, aggiungibile = false, indice = 0) {
  const div = document.createElement('div');
  div.className = 'turno';

  const inputInizio = document.createElement('input');
  inputInizio.className = 'turno-inizio';
  inputInizio.type = 'text';
  inputInizio.placeholder = 'HH:MM';
  inputInizio.inputMode = 'numeric';
  inputInizio.maxLength = 6;
  inputInizio.value = valori.inizio || '';
  inputInizio.disabled = row.dataset.modifica !== 'true';
  inputInizio.setAttribute('aria-label', 'Orario di inizio');
  configuraInputOra(inputInizio, () => {
    aggiornaTotali(row);
    aggiornaDatiRiga(row);
  });
  inputInizio.addEventListener('blur', () => {
    if (!completaOraInput(inputInizio)) return;
    aggiornaTotali(row);
    aggiornaDatiRiga(row);
  });

  const sep = document.createElement('span');
  sep.className = 'turno-separatore';
  sep.textContent = '/';

  const inputFine = document.createElement('input');
  inputFine.className = 'turno-fine';
  inputFine.type = 'text';
  inputFine.placeholder = 'HH:MM';
  inputFine.inputMode = 'numeric';
  inputFine.maxLength = 6;
  inputFine.value = valori.fine || '';
  inputFine.disabled = row.dataset.modifica !== 'true';
  inputFine.setAttribute('aria-label', 'Orario di fine');
  configuraInputOra(inputFine, () => {
    aggiornaTotali(row);
    aggiornaDatiRiga(row);
  });
  inputFine.addEventListener('blur', () => {
    if (!completaOraInput(inputFine)) return;
    aggiornaTotali(row);
    aggiornaDatiRiga(row);
  });

  const azioni = document.createElement('div');
  azioni.className = 'turno-azioni';
  const selezioneDipendente = document.createElement('input');
  selezioneDipendente.type = 'checkbox';
  selezioneDipendente.className = 'selezione-turno';
  selezioneDipendente.checked = row._turniSelezionati.has(indice);
  selezioneDipendente.setAttribute(
    'aria-label',
    `Seleziona turno ${indice + 1} di ${row._dati.nome || 'dipendente'} per copiare gli orari`
  );
  selezioneDipendente.addEventListener('change', () => {
    impostaSelezioneTurno(row, indice, selezioneDipendente.checked);
  });
  if (eliminabile) {
    const btnEliminaTurno = document.createElement('button');
    btnEliminaTurno.type = 'button';
    btnEliminaTurno.className = 'btn-elimina-turno';
    const immagineElimina = document.createElement('img');
    immagineElimina.src = 'assets/icons/elimina.png';
    immagineElimina.alt = '';
    btnEliminaTurno.appendChild(immagineElimina);
    btnEliminaTurno.title = 'Elimina turno extra';
    btnEliminaTurno.setAttribute('aria-label', 'Elimina turno extra');
    btnEliminaTurno.disabled = row.dataset.modifica !== 'true';
    btnEliminaTurno.addEventListener('click', () => {
      const intervallo = `${inputInizio.value || 'HH:MM'} - ${inputFine.value || 'HH:MM'}`;
      const eraSelezionato = row._turniSelezionati.has(indice);
      const giornoVisualizzato = selettoreGiorno.value;
      if (eraSelezionato) {
        eliminazioniTurnoInAttesa = [{ row, indice, giornoSorgente: giornoVisualizzato, intervallo }];
        aggiornaStatoControlliCopia();
        apriCopiaGiorni();
        return;
      }
      if (!window.confirm(`Sei sicuro di voler eliminare il turno ${intervallo}?`)) return;
      if (!eliminaTurnoGiorno(row, giornoVisualizzato, indice)) return;
      row._turniSelezionati.delete(indice);
      aggiornaGiorno();
    });
    azioni.appendChild(btnEliminaTurno);
  } else if (aggiungibile) {
    const btnAggiungiTurno = document.createElement('button');
    btnAggiungiTurno.type = 'button';
    btnAggiungiTurno.className = 'btn-add-turno';
    const immagineAggiungi = document.createElement('img');
    immagineAggiungi.src = 'assets/icons/+.png';
    immagineAggiungi.alt = '';
    btnAggiungiTurno.appendChild(immagineAggiungi);
    btnAggiungiTurno.title = 'Aggiungi secondo turno';
    btnAggiungiTurno.setAttribute('aria-label', 'Aggiungi secondo turno');
    btnAggiungiTurno.disabled = row.dataset.modifica !== 'true';
    btnAggiungiTurno.addEventListener('click', () => {
      const tdOrari = row.querySelector('.cell-orari');
      if (tdOrari.querySelectorAll('.turno').length >= 2) return;
      tdOrari.appendChild(creaTurno(row, {}, true, false, 1));
      row._dati.giorni[selettoreGiorno.value] = leggiTurni(row);
      if (!row._dati.inizializzato) row._dati.turni = leggiTurni(row);
      aggiornaDatiRiga(row);
      aggiornaGiorno();
      const turnoAggiunto = tdOrari.querySelectorAll('.turno')[1];
      if (turnoAggiunto) {
        turnoAggiunto.classList.remove('turno-entrata');
        void turnoAggiunto.offsetWidth;
        turnoAggiunto.classList.add('turno-entrata');
      }
    });
    azioni.appendChild(btnAggiungiTurno);
  }
  azioni.appendChild(selezioneDipendente);
  div.append(inputInizio, sep, inputFine, azioni);
  return div;
}

// Aggiungi un dipendente
function aggiungiDipendente(dati = {}) {
  const row = document.createElement('tr');
  row.className = 'dip-row';
  row.dataset.id = dati.id || `dipendente-${Date.now()}-${prossimoId++}`;
  row.dataset.modifica = dati.nome || dati.turni ? 'false' : 'true';
  row._turniSelezionati = new Set();
  row._dati = {
    nome: dati.nome || '',
    turni: dati.turni && dati.turni.length ? dati.turni : [{}],
    giorni: dati.giorni && typeof dati.giorni === 'object' ? dati.giorni : {},
    agenda: dati.agenda && typeof dati.agenda === 'object' ? dati.agenda : {},
    assenze: dati.assenze && typeof dati.assenze === 'object' ? dati.assenze : {},
    note: dati.note && typeof dati.note === 'object' && !Array.isArray(dati.note)
      ? Object.fromEntries(Object.entries(dati.note).filter(([data, testo]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(data) && typeof testo === 'string'))
      : {},
    inizializzato: dati.inizializzato !== false && Boolean(dati.turni && haOrari(dati.turni))
  };

  // Cella nome
  const tdNome = document.createElement('td');
  tdNome.className = 'cell-nome';
  const nomeMostrato = document.createElement('span');
  nomeMostrato.className = 'nome-dipendente-testo';
  impostaNomeSuRighe(nomeMostrato, row._dati.nome);
  const inputNome = document.createElement('input');
  inputNome.type = 'text';
  inputNome.placeholder = 'Nome...';
  inputNome.value = dati.nome || '';
  inputNome.disabled = row.dataset.modifica !== 'true';
  inputNome.setAttribute('aria-label', 'Nome dipendente');
  inputNome.addEventListener('input', () => {
    row._dati.nome = inputNome.value;
    impostaNomeSuRighe(nomeMostrato, row._dati.nome);
    salvaDipendenti();
  });
  inputNome.addEventListener('blur', () => {
    if (selettoreOrdinamento.value === 'az') ordinaDipendenti();
  });
  tdNome.append(nomeMostrato, inputNome);

  const azioni = document.createElement('div');
  azioni.className = 'azioni-dipendente';
  const btnModifica = document.createElement('button');
  btnModifica.type = 'button';
  btnModifica.className = 'btn-modifica';
  btnModifica.setAttribute('aria-label', row.dataset.modifica === 'true' ? 'Salva' : 'Modifica');
  btnModifica.title = row.dataset.modifica === 'true' ? 'Salva' : 'Modifica';
  const iconaModifica = document.createElement('img');
  iconaModifica.src = row.dataset.modifica === 'true' ? 'assets/icons/Save.png' : 'assets/icons/Edit.png';
  iconaModifica.alt = '';
  btnModifica.appendChild(iconaModifica);
  btnModifica.addEventListener('click', () => impostaModifica(row, btnModifica));
  const btnElimina = document.createElement('button');
  btnElimina.type = 'button';
  btnElimina.className = 'btn-elimina';
  btnElimina.setAttribute('aria-label', 'Elimina');
  btnElimina.title = 'Elimina';
  const iconaElimina = document.createElement('img');
  iconaElimina.src = 'assets/icons/elimina.png';
  iconaElimina.alt = '';
  btnElimina.appendChild(iconaElimina);
  btnElimina.hidden = row.dataset.modifica !== 'true';
  btnElimina.addEventListener('click', () => eliminaDipendente(row));
  azioni.append(btnModifica, btnElimina);
  tdNome.appendChild(azioni);

  // Cella orari
  const tdOrari = document.createElement('td');
  tdOrari.className = 'cell-orari';
  const turni = row._dati.giorni[selettoreGiorno.value] || row._dati.turni;
  turni.forEach((turno, indice) => tdOrari.appendChild(creaTurno(
    row,
    turno,
    indice > 0,
    turni.length === 1 && indice === 0,
    indice
  )));

  // Cella totale
  const tdTot = document.createElement('td');
  tdTot.className = 'cell-tot';
  const totaliValori = document.createElement('div');
  totaliValori.className = 'totali-valori';
  tdTot.appendChild(totaliValori);

  row.appendChild(tdNome);
  row.appendChild(tdOrari);
  row.appendChild(tdTot);
  dipBody.appendChild(row);
  document.querySelector('#dipendenti .dip-table').classList.add('dati-pronti');
  tdOrari.querySelectorAll('.turno').forEach(turno => {
    osservatoreAltezzeTurniAgenda.observe(turno);
  });
  configuraTrascinamento(row);

  aggiornaTotali(row);
  aggiornaStatoControlliCopia();
  salvaDipendenti();
  if (!caricamentoInCorso) {
    animaRigaEntrata(row);
    const rigaAgenda = [...agendaBody.querySelectorAll('.dip-row')]
      .find(riga => riga.dataset.id === row.dataset.id);
    if (rigaAgenda) animaRigaEntrata(rigaAgenda);
  }
  if (!dati.nome && !dati.turni) inputNome.focus();
}

function impostaModifica(row, btnModifica) {
  const inModifica = row.dataset.modifica !== 'true';
  row.dataset.modifica = inModifica ? 'true' : 'false';
  row.querySelectorAll('.cell-nome input, .turno input:not(.selezione-turno)').forEach(input => {
    input.disabled = !inModifica;
  });
  row.querySelectorAll('.btn-add-turno, .btn-elimina-turno').forEach(button => {
    button.disabled = !inModifica;
  });
  row.querySelectorAll('.btn-elimina-turno').forEach(button => {
    button.disabled = !inModifica;
  });
  const etichettaModifica = inModifica ? 'Salva' : 'Modifica';
  btnModifica.setAttribute('aria-label', etichettaModifica);
  btnModifica.title = etichettaModifica;
  btnModifica.querySelector('img').src = inModifica ? 'assets/icons/Save.png' : 'assets/icons/Edit.png';
  row.querySelector('.btn-elimina').hidden = !inModifica;
  impostaNomeSuRighe(row.querySelector('.nome-dipendente-testo'), row._dati.nome);
  if (!inModifica) salvaDipendenti();
}

function salvaModificheDipendentiAperte() {
  dipBody.querySelectorAll('.dip-row[data-modifica="true"]').forEach(row => {
    const btnModifica = row.querySelector('.btn-modifica');
    if (btnModifica) impostaModifica(row, btnModifica);
  });
}

document.addEventListener('focusin', evento => {
  const rigaDestinazione = evento.target.closest('.dip-row');
  dipBody.querySelectorAll('.dip-row[data-modifica="true"]').forEach(row => {
    if (row !== rigaDestinazione) {
      impostaModifica(row, row.querySelector('.btn-modifica'));
    }
  });
});

document.addEventListener('pointerdown', evento => {
  const rigaDestinazione = evento.target.closest('.dip-row');
  dipBody.querySelectorAll('.dip-row[data-modifica="true"]').forEach(row => {
    if (row !== rigaDestinazione) {
      impostaModifica(row, row.querySelector('.btn-modifica'));
    }
  });
}, true);

window.addEventListener('pagehide', salvaModificheDipendentiAperte);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') salvaModificheDipendentiAperte();
});

function eliminaDipendente(row) {
  if (row.classList.contains('riga-uscita')) return;
  const nome = row.querySelector('.cell-nome input').value.trim() || 'questo dipendente';
  if (!window.confirm(`Sei sicuro di voler eliminare ${nome}?`)) return;
  row.classList.add('riga-uscita');
  const rigaAgenda = [...agendaBody.querySelectorAll('.dip-row')]
    .find(riga => riga.dataset.id === row.dataset.id);
  rigaAgenda?.classList.add('riga-uscita');
  row.querySelectorAll('input, button').forEach(controllo => {
    controllo.disabled = true;
  });
  const rimuoviDipendente = () => {
    row.remove();
    salvaDipendenti();
  };
  const ultimaCella = row.querySelector('td:last-child');
  if (!ultimaCella) {
    rimuoviDipendente();
    return;
  }
  ultimaCella.addEventListener('animationend', rimuoviDipendente, { once: true });
  window.setTimeout(() => {
    if (row.isConnected) rimuoviDipendente();
  }, 650);
}

function aggiornaAzioniOrdine() {
  const personalizzato = selettoreOrdinamento.value === 'personalizzato';
  btnSalvaOrdine.disabled = !personalizzato;
  btnSalvaOrdine.hidden = !personalizzato;
  btnSalvaOrdine.textContent = modificaOrdineAttiva ? 'Salva ordine' : 'Modifica ordine';
  document.querySelectorAll('.dip-row').forEach(row => {
    row.draggable = personalizzato && modificaOrdineAttiva;
    row.classList.toggle('trascinabile', personalizzato && modificaOrdineAttiva);
  });
  aggiornaAgenda();
}

function ordinaDipendenti() {
  const righe = [...dipBody.querySelectorAll('.dip-row')];
  if (selettoreOrdinamento.value !== 'personalizzato') modificaOrdineAttiva = false;
  localStorage.setItem(ORDER_KEY, selettoreOrdinamento.value);
  if (selettoreOrdinamento.value === 'az') {
    righe.sort((a, b) => a.querySelector('.cell-nome input').value.localeCompare(
      b.querySelector('.cell-nome input').value,
      'it',
      { sensitivity: 'base' }
    ));
    righe.forEach(row => dipBody.appendChild(row));
  } else if (selettoreOrdinamento.value === 'orario') {
    righe.sort((a, b) => getMinutiInizio(a) - getMinutiInizio(b));
    righe.forEach(row => dipBody.appendChild(row));
  } else if (selettoreOrdinamento.value === 'totale') {
    righe.sort((a, b) => getTotaleMinuti(b) - getTotaleMinuti(a));
    righe.forEach(row => dipBody.appendChild(row));
  } else {
    const posizione = new Map(ordinePersonalizzato.map((id, indice) => [id, indice]));
    righe.sort((a, b) => (posizione.get(a.dataset.id) ?? Number.MAX_SAFE_INTEGER) -
      (posizione.get(b.dataset.id) ?? Number.MAX_SAFE_INTEGER));
    righe.forEach(row => dipBody.appendChild(row));
  }
  aggiornaAzioniOrdine();
  salvaDipendenti();
}

function salvaOrdinePersonalizzato() {
  if (selettoreOrdinamento.value !== 'personalizzato') return;
  if (!modificaOrdineAttiva) {
    modificaOrdineAttiva = true;
    aggiornaAzioniOrdine();
    return;
  }
  ordinePersonalizzato = [...dipBody.querySelectorAll('.dip-row')].map(row => row.dataset.id);
  localStorage.setItem(CUSTOM_ORDER_KEY, JSON.stringify(ordinePersonalizzato));
  modificaOrdineAttiva = false;
  aggiornaAzioniOrdine();
}

function configuraTrascinamento(row) {
  const trascinabile = selettoreOrdinamento.value === 'personalizzato' && modificaOrdineAttiva;
  row.draggable = trascinabile;
  row.classList.toggle('trascinabile', trascinabile);

  row.addEventListener('dragstart', event => {
    if (selettoreOrdinamento.value !== 'personalizzato' || !modificaOrdineAttiva) {
      event.preventDefault();
      return;
    }
    row.classList.add('in-trascinamento');
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', '');
  });

  row.addEventListener('dragend', () => {
    row.classList.remove('in-trascinamento');
    document.querySelectorAll('.dip-row').forEach(riga => riga.classList.remove('destinazione-trascinamento'));
  });

  row.addEventListener('dragover', event => {
    if (selettoreOrdinamento.value !== 'personalizzato' || !modificaOrdineAttiva ||
      row.classList.contains('in-trascinamento')) return;
    event.preventDefault();
    const draggedRow = document.querySelector('.in-trascinamento');
    if (!draggedRow) return;
    const rettangolo = row.getBoundingClientRect();
    const inserisciPrima = event.clientY < rettangolo.top + rettangolo.height / 2;
    row.classList.toggle('destinazione-trascinamento', true);
    if (inserisciPrima) {
      dipBody.insertBefore(draggedRow, row);
    } else {
      dipBody.insertBefore(draggedRow, row.nextSibling);
    }
  });

  row.addEventListener('dragleave', () => row.classList.remove('destinazione-trascinamento'));
  row.addEventListener('drop', event => {
    event.preventDefault();
    row.classList.remove('destinazione-trascinamento');
    salvaDipendenti();
  });
}

function caricaDipendenti() {
  try {
    const datiSalvati = localStorage.getItem(STORAGE_KEY);
    if (!datiSalvati) return;

    const dipendenti = JSON.parse(datiSalvati);
    if (!Array.isArray(dipendenti)) return;
    const ordineSalvato = localStorage.getItem(CUSTOM_ORDER_KEY);
    if (ordineSalvato) {
      const ordine = JSON.parse(ordineSalvato);
      if (Array.isArray(ordine)) ordinePersonalizzato = ordine;
    }
    const giornoSalvato = localStorage.getItem(DAY_KEY);
    if (giornoSalvato && selettoreGiorno.querySelector(`option[value="${giornoSalvato}"]`)) {
      selettoreGiorno.value = giornoSalvato;
    }
    const dataSalvata = localStorage.getItem(AGENDA_DATE_KEY);
    if (dataSalvata && /^\d{4}-\d{2}-\d{2}$/.test(dataSalvata)) {
      agendaSelettoreData.value = dataSalvata;
    }
    const ordinamentoSalvato = localStorage.getItem(ORDER_KEY);
    if (ordinamentoSalvato === 'az' || ordinamentoSalvato === 'orario' ||
      ordinamentoSalvato === 'totale' || ordinamentoSalvato === 'personalizzato') {
      selettoreOrdinamento.value = ordinamentoSalvato;
    }
    aggiornaSelettoreAnimato(selettoreGiorno);
    aggiornaSelettoreAnimato(selettoreOrdinamento);
    aggiornaAzioniOrdine();
    caricamentoInCorso = true;
    dipendenti.forEach(aggiungiDipendente);
    caricamentoInCorso = false;
    const idsPresenti = new Set(dipendenti.map(dipendente => dipendente.id).filter(Boolean));
    ordinePersonalizzato = [
      ...ordinePersonalizzato.filter(id => idsPresenti.has(id)),
      ...dipendenti.map(dipendente => dipendente.id).filter(id => id && !ordinePersonalizzato.includes(id))
    ];
    ordinaDipendenti();
  } catch (error) {
    console.error('Impossibile caricare i dipendenti salvati:', error);
  }
}

[
  selettoreGiorno,
  selettoreOrdinamento,
  agendaSelettoreOrdinamento
].forEach(inizializzaSelettoreAnimato);
document.addEventListener('click', chiudiSelettoriAnimatiFuori);

btnAggiungi.addEventListener('click', aggiungiDipendente);
selettoreOrdinamento.addEventListener('change', ordinaDipendenti);
selettoreGiorno.addEventListener('change', () => {
  aggiornaColoriGiorniCopia();
  aggiornaGiorno();
});
btnSalvaOrdine.addEventListener('click', salvaOrdinePersonalizzato);
document.querySelectorAll('.giorno-destinazione input').forEach(checkbox => {
  checkbox.addEventListener('change', aggiornaStatoControlliCopia);
});
document.querySelectorAll('.giorni-sorgente-pulsanti button').forEach(button => {
  button.addEventListener('click', () => {
    if (selettoreGiorno.value === button.dataset.giorno) {
      button.classList.remove('giorno-premuto');
      void button.offsetWidth;
      button.classList.add('giorno-premuto');
      return;
    }
    selettoreGiorno.value = button.dataset.giorno;
    selettoreGiorno.dispatchEvent(new Event('change', { bubbles: true }));
  });
});
btnApriCopiaGiorni.addEventListener('click', apriCopiaGiorni);
btnChiudiCopiaGiorni.addEventListener('click', chiudiCopiaGiorni);
popupCopiaGiorni.addEventListener('click', evento => {
  if (evento.target === popupCopiaGiorni) chiudiCopiaGiorni();
});
document.addEventListener('keydown', evento => {
  if (evento.key === 'Escape' && !popupCopiaGiorni.hidden) chiudiCopiaGiorni();
});
btnApplicaGiorniSelezionati.addEventListener('click', () => {
  const giorni = [...document.querySelectorAll('.giorno-destinazione input:checked')]
    .map(checkbox => checkbox.value);
  if (eliminazioniTurnoInAttesa.length > 0) {
    const intervallo = eliminazioniTurnoInAttesa.map(({ intervallo }) => intervallo).join(', ');
    if (!window.confirm(`Confermi l'eliminazione del turno ${intervallo} dal giorno sorgente e dai giorni selezionati (${giorni.join(', ')})?`)) return;
  }
  applicaCopiaGiorni(giorni);
  chiudiCopiaGiorni();
});
btnApplicaPopupTuttiGiorni.addEventListener('click', () => {
  if (eliminazioniTurnoInAttesa.length > 0) {
    const intervallo = eliminazioniTurnoInAttesa.map(({ intervallo }) => intervallo).join(', ');
    if (!window.confirm(`Confermi l'eliminazione del turno ${intervallo} da tutti i giorni?`)) return;
  }
  applicaCopiaGiorni(GIORNI_SETTIMANA);
  chiudiCopiaGiorni();
});
btnApplicaTuttiGiorni.addEventListener('click', () => {
  if (eliminazioniTurnoInAttesa.length > 0) {
    const intervallo = eliminazioniTurnoInAttesa.map(({ intervallo }) => intervallo).join(', ');
    if (!window.confirm(`Confermi l'eliminazione del turno ${intervallo} da tutti i giorni?`)) return;
  }
  applicaCopiaGiorni(GIORNI_SETTIMANA);
});
agendaSelettoreOrdinamento.addEventListener('change', () => {
  selettoreOrdinamento.value = agendaSelettoreOrdinamento.value;
  aggiornaSelettoreAnimato(selettoreOrdinamento);
  ordinaDipendenti();
});
agendaBtnCompletaGiorno.addEventListener('click', segnaGiornoCompletato);
agendaSelettoreData.addEventListener('change', () => {
  impostaDataAgenda(agendaSelettoreData.value);
});
agendaGiornoPrecedente.addEventListener('click', () => spostaDataAgenda(-1));
agendaGiornoSuccessivo.addEventListener('click', () => spostaDataAgenda(1));
riepilogoMese.addEventListener('change', aggiornaRiepilogo);
riepilogoMeseVisibile.addEventListener('click', () => {
  if (typeof riepilogoMese.showPicker === 'function') {
    riepilogoMese.showPicker();
  } else {
    riepilogoMese.focus();
  }
});
function aggiungiSuggerimentoAssenza(testo) {
  const valore = testo.trim();
  if (!valore) return;
  if (!suggerimentiAssenza.includes(valore)) {
    suggerimentiAssenza.push(valore);
    salvaSuggerimentiAssenza();
    renderSuggerimentiAssenza();
  }
}
btnAggiungiSuggerimento.addEventListener('click', () => {
  const testo = motivazioneAssenza.value.trim();
  if (testo) {
    aggiungiSuggerimentoAssenza(testo);
    nuovoSuggerimento.value = '';
    nuovoSuggerimentoArea.hidden = true;
    return;
  }
  nuovoSuggerimentoArea.hidden = false;
  nuovoSuggerimento.focus();
});
function salvaNuovoSuggerimento() {
  const testo = nuovoSuggerimento.value;
  if (!testo) return;
  aggiungiSuggerimentoAssenza(testo);
  nuovoSuggerimento.value = '';
  nuovoSuggerimentoArea.hidden = true;
}
btnSalvaSuggerimento.addEventListener('click', salvaNuovoSuggerimento);
nuovoSuggerimento.addEventListener('keydown', evento => {
  if (evento.key === 'Enter') salvaNuovoSuggerimento();
});
btnAnnullaAssenza.addEventListener('click', chiudiPopupAssenza);
btnSalvaAssenza.addEventListener('click', salvaAssenzaDaPopup);
popupAssenza.addEventListener('click', evento => {
  if (evento.target === popupAssenza) chiudiPopupAssenza();
});
btnChiudiDettaglioAssenza.addEventListener('click', () => {
  popupDettaglioAssenza.hidden = true;
});
popupDettaglioAssenza.addEventListener('click', evento => {
  if (evento.target === popupDettaglioAssenza) popupDettaglioAssenza.hidden = true;
});
btnEsportaMese.addEventListener('click', esportaMese);
btnImportaMese.addEventListener('click', () => fileImportaMese.click());
btnStampaMese.addEventListener('click', apriAnteprimaRiepilogo);
btnScaricaRiepilogoPdf.addEventListener('click', scaricaRiepilogoPdf);
btnStampaRiepilogo.addEventListener('click', stampaRiepilogo);
btnChiudiRiepilogoAnteprima.addEventListener('click', () => riepilogoAnteprima.close());
fileImportaMese.addEventListener('change', () => {
  const file = fileImportaMese.files[0];
  if (!file) return;
  const lettore = new FileReader();
  lettore.addEventListener('load', () => {
    try {
      aggiornaDatiDaImportazione(JSON.parse(lettore.result));
    } catch (error) {
      console.error('Impossibile importare il mese:', error);
      window.alert('Il file selezionato non è un mese Agenda valido.');
    } finally {
      fileImportaMese.value = '';
    }
  });
  lettore.readAsText(file);
});
riepilogoMesePrecedente.addEventListener('click', () => {
  const data = new Date(`${riepilogoMese.value}-01T12:00:00`);
  data.setMonth(data.getMonth() - 1);
  riepilogoMese.value = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
  aggiornaMeseRiepilogoVisibile();
  aggiornaRiepilogo();
});
riepilogoMeseSuccessivo.addEventListener('click', () => {
  const data = new Date(`${riepilogoMese.value}-01T12:00:00`);
  data.setMonth(data.getMonth() + 1);
  riepilogoMese.value = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
  aggiornaMeseRiepilogoVisibile();
  aggiornaRiepilogo();
});
caricaDipendenti();
const oggi = new Date();
agendaSelettoreData.value = [
  oggi.getFullYear(),
  String(oggi.getMonth() + 1).padStart(2, '0'),
  String(oggi.getDate()).padStart(2, '0')
].join('-');
localStorage.setItem(AGENDA_DATE_KEY, agendaSelettoreData.value);
aggiornaDataAgendaVisibile();
const oggiRiepilogo = new Date();
riepilogoMese.value = `${oggiRiepilogo.getFullYear()}-${String(oggiRiepilogo.getMonth() + 1).padStart(2, '0')}`;
aggiornaMeseRiepilogoVisibile();
aggiornaAgenda();
aggiornaRiepilogo();
document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('active', tab.dataset.tab === 'agenda'));
document.querySelectorAll('.page').forEach(page => {
  page.hidden = page.id !== 'agenda';
});