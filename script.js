document.addEventListener('DOMContentLoaded', () => {
    const playPauseBtn = document.getElementById('play-pause');
    const trackName = document.getElementById('track-name');
    const playlistItems = document.querySelectorAll('.playlist li');
    const canvas = document.getElementById('wave');
    const ctx = canvas.getContext('2d');
    const seekSlider = document.getElementById('seek-slider');

    if (!playPauseBtn || !trackName || playlistItems.length === 0 || !canvas || !seekSlider) return;

    let currentTrackIndex = 0;
    let audio = new Audio();

    let audioCtx, analyser, source, dataArray, bufferLength;

    function resizeCanvas() {
        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;
    }

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas(); // начальная подгонка

    function setupVisualizer() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            source = audioCtx.createMediaElementSource(audio);
            analyser = audioCtx.createAnalyser();
            source.connect(analyser);
            analyser.connect(audioCtx.destination);
            analyser.fftSize = 1024;
            bufferLength = analyser.frequencyBinCount;
            dataArray = new Uint8Array(bufferLength);
        }
        draw();
    }

    function draw() {
        requestAnimationFrame(draw);
        analyser.getByteFrequencyData(dataArray);

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const sliceWidth = canvas.width / bufferLength;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height);

        for (let i = 0; i < bufferLength; i++) {
            const y = canvas.height - (dataArray[i] / 255) * canvas.height * 0.8;
            if (i === 0) {
                ctx.moveTo(i * sliceWidth, y);
            } else {
                const prevY = canvas.height - (dataArray[i - 1] / 255) * canvas.height * 0.8;
                ctx.quadraticCurveTo((i - 0.5) * sliceWidth, (prevY + y) / 2, i * sliceWidth, y);
            }
        }
        ctx.lineTo(canvas.width, canvas.height);
        ctx.closePath();

        const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, '#ddd');
        gradient.addColorStop(0.5, '#999');
        gradient.addColorStop(1, '#222');

        ctx.fillStyle = gradient;
        ctx.fill();
    }

    audio.src = playlistItems[currentTrackIndex].dataset.src;
    trackName.textContent = playlistItems[currentTrackIndex].textContent;
    playlistItems[currentTrackIndex].classList.add('active');

    function playTrack(index) {
        audio.src = playlistItems[index].dataset.src;
        trackName.textContent = playlistItems[index].textContent;
        playlistItems.forEach(item => item.classList.remove('active'));
        playlistItems[index].classList.add('active');
        audio.play()
            .then(() => setupVisualizer())
            .catch(() => console.log('Tap to play'));
        playPauseBtn.textContent = '⏸';
    }

    playlistItems.forEach((item, index) => {
        item.addEventListener('click', () => {
            currentTrackIndex = index;
            playTrack(index);
        });
        // Поддержка тача для мобильных
        item.addEventListener('touchstart', () => {
            currentTrackIndex = index;
            playTrack(index);
        });
    });

    playPauseBtn.addEventListener('click', () => {
        if (audio.paused) {
            audio.play().then(() => setupVisualizer()).catch(() => console.log('Tap track'));
            playPauseBtn.textContent = '⏸';
        } else {
            audio.pause();
            playPauseBtn.textContent = '▶';
        }
    });

    playPauseBtn.addEventListener('touchstart', () => {
        if (audio.paused) {
            audio.play().then(() => setupVisualizer()).catch(() => console.log('Tap track'));
            playPauseBtn.textContent = '⏸';
        } else {
            audio.pause();
            playPauseBtn.textContent = '▶';
        }
    });

    audio.addEventListener('ended', () => {
        currentTrackIndex = (currentTrackIndex + 1) % playlistItems.length;
        playTrack(currentTrackIndex);
    });

    // Слайдер с поддержкой тач-событий
    const updateAudioTime = (value) => {
        if (audio.duration) audio.currentTime = (value / 100) * audio.duration;
    };

    seekSlider.addEventListener('input', () => updateAudioTime(seekSlider.value));
    seekSlider.addEventListener('touchmove', (e) => updateAudioTime(e.target.value));
});
