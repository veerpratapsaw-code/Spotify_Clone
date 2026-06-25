let songs = [];
let currentSongName;
let currentFolder; // NEW: We need to remember which folder we are currently in!
let allSongsCatalog = []; // Master list of every song across all playlists for Global Search!

function secondsToMinutesSeconds(seconds) {
  if (isNaN(seconds) || seconds < 0) {
    return "00:00";
  }

  let minutes = Math.floor(seconds / 60);
  let remainingSeconds = Math.floor(seconds % 60);

  let formattedMinutes = String(minutes).padStart(2, "0");
  let formattedSeconds = String(remainingSeconds).padStart(2, "0");

  return `${formattedMinutes}:${formattedSeconds}`;
}

let currentSong = new Audio();

const play_music = (track) => {
  currentSong.src = `/assets/songs/${currentFolder}/${encodeURIComponent(track)}`;
  currentSong.play();
};

let database = {};

async function getPlaylists() {
  let a = await fetch("/songs.json");
  database = await a.json();
  let playlists = Object.keys(database);
  return playlists;
}

async function getSongs(folder) {
  let playlistSongs = database[folder];
  return playlistSongs;
}

async function main() {
  function updateSidebarPlayIcon(isPlaying) {
    document.querySelector(".playbar_main img").src = isPlaying
      ? "assets/SVG/pause.svg"
      : "assets/SVG/play2.svg";
    document.querySelectorAll(".songcard_playbtn img").forEach((img) => {
      img.src = "assets/SVG/play2.svg";
    });

    if (isPlaying && currentSong.src) {
      let decodedUrl = decodeURIComponent(currentSong.src);
      let currentFileName = decodedUrl.split("/").pop().split("\\").pop();

      let lis = document.querySelectorAll(".songlist li");
      for (let li of lis) {
        let songNameInSidebar =
          li.querySelector(".songName").innerHTML.trim() + ".mp3";
        if (songNameInSidebar === currentFileName) {
          li.querySelector(".songcard_playbtn img").src =
            "assets/SVG/pause.svg";
          break;
        }
      }
    }
  }

  currentSong.addEventListener("play", () => updateSidebarPlayIcon(true));
  currentSong.addEventListener("pause", () => updateSidebarPlayIcon(false));

  let playlists = await getPlaylists();
  for (const folder of playlists) {
    let folderSongs = await getSongs(folder);
    for (const song of folderSongs) {
      allSongsCatalog.push({
        folder: folder,
        filename: song,
        cleanName: song.replace(".mp3", ""),
      });
    }
  }

  let cardContainer = document.querySelector(".card-container");

  cardContainer.innerHTML = "";

  for (let i = 0; i < playlists.length; i++) {
    let folderName = playlists[i];

    cardContainer.innerHTML += `
      <div class="card" data-folder="${folderName}">
        <img
          src="/assets/songs/${folderName}/cover.jpg"
          alt="${folderName}"
        />
        <button class="play">
          <img src="assets/SVG/play.svg" alt="" />
        </button>
        <h3>${folderName}</h3>
        <p>Spotify Playlist</p>
      </div>
    `;
  }

  Array.from(document.getElementsByClassName("card")).forEach((card) => {
    card.addEventListener("click", async (e) => {
      let folderName = card.dataset.folder;
      currentFolder = folderName;

      console.log(`Loading songs from: ${folderName}`);
      songs = await getSongs(folderName);

      let songUL = document.querySelector(".songlist ul");
      songUL.innerHTML = "";

      for (const song of songs) {
        let cleanName = song.replace(".mp3", "");

        songUL.innerHTML += `<li>
          <div class="songcard flex">
            <div class="coverImg">
              <img src="/assets/songs/${folderName}/cover.jpg" alt="" />
            </div>
            <div class="songInfo">
              <div class="songName">${cleanName}</div>
              <div class="artistName">Various Artists</div>
            </div>
            <button class="songcard_playbtn">
              <img src="assets/SVG/play2.svg" alt="" />
            </button>
          </div>
        </li>`;
      }

      Array.from(
        document.querySelector(".songlist").getElementsByTagName("li"),
      ).forEach((element) => {
        element.addEventListener("click", () => {
          let trackName =
            element.querySelector(".songName").innerHTML.trim() + ".mp3";

          play_music(trackName);

          document.querySelector(".songinfo_bottom").innerHTML =
            trackName.replace(".mp3", "");
        });
      });

      if (window.innerWidth <= 1155) {
        document.querySelector(".left").style.left = "1px";
        document.querySelector(".left").style.width = "min(96vw, 700px)";
      }

      if (e.target.closest(".play")) {
        if (songs.length > 0) {
          play_music(songs[0]);
          document.querySelector(".songinfo_bottom").innerHTML =
            songs[0].replace(".mp3", "");
        }
      }
    });
  });

  let play = document.querySelector(".playbar_main");

  play.addEventListener("click", () => {
    if (songs.length === 0) return;

    if (currentSong.paused) {
      if (!currentSong.src || currentSong.src.endsWith("undefined")) {
        play_music(songs[0]);
        document.querySelector(".songinfo_bottom").innerHTML = songs[0]
          .replaceAll("%20", " ")
          .replace(".mp3", "");
      } else {
        currentSong.play();
      }
    } else {
      currentSong.pause();
    }
  });

  currentSong.addEventListener("timeupdate", () => {
    let current = secondsToMinutesSeconds(currentSong.currentTime);
    let duration = secondsToMinutesSeconds(currentSong.duration);
    let songTIME = document.querySelector(".songtime");
    songTIME.innerHTML = `${current}/${duration}`;

    if (!isNaN(currentSong.duration)) {
      document.querySelector("#seekbar").value =
        (currentSong.currentTime / currentSong.duration) * 100;
    }
  });

  document.querySelector("#seekbar").addEventListener("input", (e) => {
    if (!isNaN(currentSong.duration)) {
      currentSong.currentTime = currentSong.duration * (e.target.value / 100);
    }
  });

  document.querySelector(".hamburger").addEventListener("click", (e) => {
    document.querySelector(".left").style.left = "1px";
    document.querySelector(".left").style.width = "min(96vw, 700px)";
  });
  document.querySelectorAll(".close").forEach((closeBtn) => {
    closeBtn.addEventListener("click", () => {
      document.querySelector(".left").style.left = "-800px";
      document.querySelector(".left").style.width = "30vw";
    });
  });

  // adding eventlistener for the prev and next buttonwa!
  let previous = document.querySelector("#previous");
  let next = document.querySelector("#next");

  previous.addEventListener("click", () => {
    if (songs.length === 0) return; // Do nothing if no playlist selected

    // We MUST decode the filename so it matches the clean names in our songs array!
    let decodedUrl = decodeURIComponent(currentSong.src);
    let currentFileName = decodedUrl.split("/").pop().split("\\").pop();
    let index = songs.indexOf(currentFileName);

    if (index > 0) {
      play_music(songs[index - 1]);
      document.querySelector(".songinfo_bottom").innerHTML = songs[
        index - 1
      ].replace(".mp3", "");
    } else {
      play_music(songs[songs.length - 1]);
      document.querySelector(".songinfo_bottom").innerHTML = songs[
        songs.length - 1
      ].replace(".mp3", "");
    }
  });

  next.addEventListener("click", () => {
    if (songs.length === 0) return; // Do nothing if no playlist selected

    let decodedUrl = decodeURIComponent(currentSong.src);
    let currentFileName = decodedUrl.split("/").pop().split("\\").pop();
    let index = songs.indexOf(currentFileName);

    if (index + 1 < songs.length) {
      play_music(songs[index + 1]);
      document.querySelector(".songinfo_bottom").innerHTML = songs[
        index + 1
      ].replace(".mp3", "");
    } else {
      play_music(songs[0]);
      document.querySelector(".songinfo_bottom").innerHTML = songs[0].replace(
        ".mp3",
        "",
      );
    }
  });

  const value = document.querySelector("#value");
  const input = document.querySelector("#volume");
  value.textContent = input.value;
  input.addEventListener("input", (event) => {
    let Volume = input.value;
    console.log("volume set at :" + Volume);
    currentSong.volume = Volume;
    if (Volume > 0.5 && Volume <= 1) {
      document.querySelector(".volIcon img").src = "assets/SVG/max_vol.svg";
    } else if (Volume > 0 && Volume <= 0.5) {
      document.querySelector(".volIcon img").src = "assets/SVG/min_vol.svg";
    } else if (Volume == 0) {
      document.querySelector(".volIcon img").src = "assets/SVG/mute_vol.svg";
    }
  });

  VOLUME_ICON.addEventListener("click", () => {
    if (currentSong.volume > 0.5 && currentSong.volume <= 1) {
      currentSong.volume = 0.5;
      console.log("volume set at : 50%");
      input.value = 0.5;
      document.querySelector(".volIcon img").src = "assets/SVG/min_vol.svg";
    } else if (currentSong.volume > 0 && currentSong.volume <= 0.5) {
      currentSong.volume = 0;
      console.log("volume set at : 0%");
      input.value = 0;
      document.querySelector(".volIcon img").src = "assets/SVG/mute_vol.svg";
    } else if (input.value == 0) {
      currentSong.volume = 1;
      console.log("volume set at : 100%");
      input.value = 1;
      document.querySelector(".volIcon img").src = "assets/SVG/max_vol.svg";
    }
  });

  currentSong.addEventListener("ended", () => {
    next.click();
  });

  // --- KEYBOARD SHORTCUTS LOGIC ---
  document.addEventListener("keydown", (e) => {
    // If the user is typing in a text box (like a search bar), ignore keyboard shortcuts!
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

    if (e.code === "Space") {
      e.preventDefault(); // Stop the spacebar from scrolling the page down
      play.click(); // Simulate a mouse click on the Play/Pause button
    } else if (e.code === "ArrowRight") {
      next.click(); // Simulate clicking Next
    } else if (e.code === "ArrowLeft") {
      previous.click(); // Simulate clicking Previous
    } else if (e.code === "KeyM" || e.code === "keym") {
      VOLUME_ICON.click(); // Simulate clicking the Mute button
    } else if (e.code === "Tab") {
      e.preventDefault(); // Stop Tab from highlighting random elements on the screen

      // 1. Find which playlist we are currently listening to
      let currentPlaylistIndex = playlists.indexOf(currentFolder);

      // 2. Determine the next playlist index
      let newIndex;
      if (e.shiftKey) {
        // Shift + Tab: Go backward (if at 0, wrap around to the end)
        newIndex =
          currentPlaylistIndex > 0
            ? currentPlaylistIndex - 1
            : playlists.length - 1;
      } else {
        // Just Tab: Go forward (if at the end, wrap around to 0)
        newIndex = (currentPlaylistIndex + 1) % playlists.length;
      }

      // 3. Find the card element for the new playlist and virtually "click" it!
      let newFolder = playlists[newIndex];
      let cardToClick = document.querySelector(
        `.card[data-folder="${newFolder}"]`,
      );
      if (cardToClick) {
        cardToClick.click();
      }
    } else if (e.code === "KeyS" || e.code === "keys") {
      e.preventDefault();
      document.querySelector("#global-search").focus();
    }
  });

  // --- GLOBAL SEARCH LOGIC ---
  let globalSearch = document.querySelector("#global-search");
  let searchResultsContainer = document.querySelector(
    "#search-results-container",
  );
  let mainHeading = document.querySelector(".main-heading");

  globalSearch.addEventListener("input", (e) => {
    let query = e.target.value.toLowerCase().trim();

    if (query.length === 0) {
      // Show default home view
      cardContainer.classList.remove("hidden");
      mainHeading.classList.remove("hidden");
      searchResultsContainer.classList.add("hidden");
      searchResultsContainer.innerHTML = "";
      return;
    }

    // Switch to search view
    cardContainer.classList.add("hidden");
    mainHeading.classList.add("hidden");
    searchResultsContainer.classList.remove("hidden");

    // Filter the master catalog
    let results = allSongsCatalog.filter((song) =>
      song.cleanName.toLowerCase().includes(query),
    );

    if (results.length === 0) {
      searchResultsContainer.innerHTML = `<h2 style="color: white; padding-bottom: 20px;">No results found for "${query}"</h2>`;
      return;
    }

    // Render the results as beautiful cards!
    let htmlStr = `<h2 style="color: white; padding-bottom: 20px;">Top Results</h2>
                   <div class="card-container">`;

    results.forEach((song) => {
      htmlStr += `
        <div class="card search-result-card" data-folder="${song.folder}" data-song="${song.filename}">
          <img src="/assets/songs/${song.folder}/cover.jpg" alt="" />
          <button class="play">
            <img src="assets/SVG/play.svg" alt="" />
          </button>
          <h3>${song.cleanName}</h3>
          <p>${song.folder}</p>
        </div>
      `;
    });
    htmlStr += `</div>`;
    searchResultsContainer.innerHTML = htmlStr;

    // Attach click listeners to the dynamically created search result cards
    document.querySelectorAll(".search-result-card").forEach((card) => {
      card.addEventListener("click", () => {
        let folder = card.dataset.folder;
        let songFile = card.dataset.song;

        // CRITICAL: Update global state so the playbar controls know where we are!
        currentFolder = folder;
        // Rebuild the 'songs' array for this folder based on the catalog so next/prev works
        songs = allSongsCatalog
          .filter((s) => s.folder === folder)
          .map((s) => s.filename);

        play_music(songFile);
        document.querySelector(".songinfo_bottom").innerHTML = songFile.replace(
          ".mp3",
          "",
        );
      });
    });
  });

  // --- SIDEBAR NAVIGATION LOGIC ---
  document.querySelector("#sidebar-home").addEventListener("click", () => {
    globalSearch.value = "";
    cardContainer.classList.remove("hidden");
    mainHeading.classList.remove("hidden");
    searchResultsContainer.classList.add("hidden");
    searchResultsContainer.innerHTML = "";

    // Auto-close sidebar on small screens
    if (window.innerWidth <= 1155) {
      document.querySelector(".left").style.left = "-1000px";
    }
  });

  document.querySelector("#sidebar-search").addEventListener("click", () => {
    globalSearch.focus();

    // Auto-close sidebar on small screens
    if (window.innerWidth <= 1155) {
      document.querySelector(".left").style.left = "-1000px";
    }
  });
}
main();
