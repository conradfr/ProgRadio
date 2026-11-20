export default {
  message: {
    consent: {
      accept: 'Igen',
      allow: 'Szeretnék személyre szabott hirdetéseket?',
      deny: 'Nem',
      disclaimer: '(Nem adjuk el az ügyfeleink adatait)'
    },
    loading: 'Betöltés...',
    generic: {
      delete: 'Törlés',
      error: 'Hiba történt.'
    },
    now_page: {
      back: '← Vissza a teljes műsorrácsra',
      title: 'Most a rádióban'
    },
    params_page: {
      automatic: 'Automatikus',
      automatic_help: 'A kapcsolat típusa (ADSL, optikai kábel, 4G...) és a sávszélesség alapján.',
      deactivated: 'Kikapcsolva',
      description: 'A streaming kezdetén megjelenő hirdetések és a betöltési idők csökkentése érdekében a lejátszó tovább játszhatja az előző adását néhány percig, amikor rádióállomást vált vagy szüneteltet.',
      duration_10: '10 percig',
      duration_30: '30 percig',
      no_support: 'A böngészője nem támogatja az automatikus észlelést.',
      save: 'Mentés',
      sub_title: 'Egyidejű adások lejátszása',
      title: 'Lejátszó beállításai',
      two_flux: 'Két egyidejű adás',
      updated: 'Beállítások frissítve'
    },
    player: {
      volume: 'Hangerő',
      autoplay_error: 'A böngészője nem engedélyezi a média automatikus lejátszását. Kérjük, kattintson újra a "Hallgasson" gombra.',
      play_error: 'Lejátszási hiba',
      placeholder: 'Kattintson egy logóra a lejátszás elindításához',
      previous: 'Hallgassa újra a {radio}-t',
      like_song: 'Tetszik ez a dal',
      save_song: 'Mentse ezt a dalt ({song})',
      save_song_not_logged: 'Mentse ezt a dalt (csak bejelentkezett felhasználók)',
      save_song_no_title: 'Mentse ezt a dalt (cím nem elérhető)',
      song_saved: 'A dal mentve.',
      song_liked: 'Hozzon létre egy fiókot a kedvenc dalai mentéséhez.',
      favorites: {
        add: 'A rádió hozzáadása a kedvenceimhez',
        remove: 'Eltávolítás a kedvencek közül'
      },
      output: {
        choose: 'Válasszon hangkimenetet',
        choose_label: 'Válasszon hangkimenetet:',
        save: 'Mentés alapértelmezett kimenetként',
        pause_if_disconnect: 'Lejátszás leállítása, ha a kimenet lecsatlakozik',
      },
      timer: {
        cancelled: 'Az időzítő törölve',
        end_in: 'Az időzítő 0 perc múlva lejár | Az időzítő {minutes} perc múlva lejár | Az időzítő {minutes} perc múlva lejár',
        finish: 'Lejátszás leállítása (időzítő)',
        modal: {
          abrv: 'perc',
          cancel: 'Időzítő törlése',
          close: 'Bezárás',
          length: 'Időtartam',
          placeholder: 'Perc',
          quick: 'Gyors választás',
          set: 'Időzítő indítása',
          title: 'Időzítő',
          x_minutes: '{minutes} perc',
          x_hours: '{hours} óra'
        },
        set: 'Az időzítő 0 percre van beállítva | Az időzítő {minutes} percre van beállítva | Az időzítő {minutes} percre van beállítva',
        title: 'Időzítő',
        tooltip: 'Kattintson ide az időzítő bekapcsolásához'
      },
      chat: {
        close: 'Bezárás',
        message_placeholder: 'Üzenet',
        name: 'Név:',
        page_title: 'Csevegő: {radio}',
        send: 'Küldés',
        title: 'Csevegőszoba {radio}',
        title_new_messages: 'Csevegőszoba (új üzenetek)',
        like_song_generic_name: 'Valaki',
        like_song: '{name} kedveli ezt: {song}'
      },
      video: {
        title: 'Videó lejátszó'
      },
    },
    radio_page: {
      back: '← Vissza a teljes műsorrácsra',
      current: '↓ Ugrás a jelenlegi műsorra',
      no_schedule: 'Műsorok nem elérhetők.',
      play: 'Hallgassa a {radio}-t',
      stop: 'Állítsa le a {radio}-t',
      title: 'A {radio} műsorai és streamingje',
      webradios: 'Webrádiók',
      select_region: 'Válasszon egy régiót'
    },
    schedule: {
      no_schedule: 'Műsorok nem elérhetők :(',
      no_radio: 'Nincs rádió ebben a kategóriában',
      no_radio_favorites: 'Nincsenek kedvenc rádióállomásai',
      preroll_filter: 'Rádiók reklámmal a kezdetén',
      title: 'Minden rádió műsora és online hallgatása',
      today: 'Ma',
      tomorrow: 'Holnap',
      tooltip: 'További rádiók itt',
      radio_list: {
        page: 'Műsorok oldala',
        pick_region_title: 'Válasszon régiót',
        region: {
          modal: {
            close: 'Bezárás',
          }
        }
      }
    },
    songs_page: {
      buy: 'Vásárlás',
      buy_amazon: 'Amazon',
      find: 'Keresés',
      find_deezer: 'Deezer',
      find_itunes: 'iTunes',
      find_spotify: 'Spotify',
      find_youtube: 'Youtube',
      no_songs: 'Nincsenek mentett dalok.',
      title: 'Mentett dalok',
    },
    popular_songs: {
      title: 'Népszerű dalok'
    },
    streaming: {
      about: 'A rádióról',
      categories: {
        all_countries: 'Minden ország',
        favorites: 'Kedvencek',
        last: 'Emberek hallgatnak...',
        history: 'Előzményeim'
      },
      close: 'Vissza',
      country: 'Ország',
      country_search_no_result: 'Nem található ország',
      listeners_title: 'Hallgatók',
      listeners: 'Jelenleg nincs hallgató. | Jelenleg egy hallgató van. | Jelenleg {count} hallgató van.',
      more: 'Több megtekintése',
      no_results: 'Nincs rádió',
      play: 'Hallgassa a {radio}-t',
      playing: 'Cím',
      no_playing_title: 'Nincs információ az aktuális számról',
      playing_errors: 'Lejátszási hibák jelentettek be ehhez a rádióhoz',
      popup: 'Egy felugró ablaknak nyitva kell lennie ehhez a rádió lejátszásához',
      history: 'Utolsó dalok',
      random: 'Véletlenszerű rádió lejátszása',
      search_placeholder: 'Keresés név, stílus, tartalom szerint...',
      stop: 'Leállítás',
      stream_page_title: '{radio} élő hallgatása és ingyen',
      sort: {
        name: 'ABC sorrendben',
        popularity: 'Népszerűség szerint',
        random: 'Véletlenszerű sorrendben',
        last: 'Utolsó hallgatás szerint (világ)',
        user_last: 'Utolsó hallgatás szerint (én)'
      },
      suggest: 'Javasoljon egy frissítést',
      title: 'A világ rádiói streamingben',
      website: 'Weboldal'
    },
    toast: {
      home: {
        enabled: 'Az oldal be van kapcsolva, mint kezdőoldal.',
        disabled: 'Az oldal ki van kapcsolva, mint kezdőoldal.'
      }
    }
  },
};
