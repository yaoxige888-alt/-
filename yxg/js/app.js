(function () {
  'use strict';

  // ========== 轮播 ==========
  var CAROUSEL_INTERVAL = 4000; // 4 秒/张
  var slides = document.querySelectorAll('.carousel-slide');
  var track = document.querySelector('.carousel-track');
  var indicatorsEl = document.getElementById('carousel-indicators');
  var playToggle = document.getElementById('carousel-play-toggle');
  var prevBtn = document.getElementById('carousel-prev');
  var nextBtn = document.getElementById('carousel-next');
  var section = document.getElementById('carousel-section');

  var currentIndex = 0;
  var totalSlides = slides.length;
  var timer = null;
  var isPaused = false;
  var touchStartX = 0;
  var touchEndX = 0;

  function goToSlide(index) {
    if (index < 0) index = totalSlides - 1;
    if (index >= totalSlides) index = 0;
    currentIndex = index;
    slides.forEach(function (s, i) {
      s.classList.toggle('active', i === currentIndex);
    });
    if (indicatorsEl) {
      var tabs = indicatorsEl.querySelectorAll('[role="tab"]');
      tabs.forEach(function (t, i) {
        t.setAttribute('aria-selected', i === currentIndex ? 'true' : 'false');
      });
    }
  }

  function next() {
    goToSlide(currentIndex + 1);
  }

  function prev() {
    goToSlide(currentIndex - 1);
  }

  function startTimer() {
    stopTimer();
    if (isPaused) return;
    timer = setInterval(next, CAROUSEL_INTERVAL);
  }

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  // 指示器
  if (indicatorsEl && totalSlides) {
    for (var i = 0; i < totalSlides; i++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      btn.setAttribute('aria-label', '第 ' + (i + 1) + ' 张');
      btn.addEventListener('click', function (idx) {
        return function () {
          goToSlide(idx);
          startTimer();
        };
      }(i));
      indicatorsEl.appendChild(btn);
    }
  }

  // 暂停/播放
  if (playToggle) {
    playToggle.addEventListener('click', function () {
      isPaused = !isPaused;
      playToggle.classList.toggle('is-paused', isPaused);
      playToggle.setAttribute('aria-label', isPaused ? '继续轮播' : '暂停轮播');
      playToggle.setAttribute('title', isPaused ? '播放' : '暂停');
      if (isPaused) {
        stopTimer();
      } else {
        startTimer();
      }
    });
  }

  // hover 轮播区暂停
  if (section) {
    section.addEventListener('mouseenter', function () {
      stopTimer();
    });
    section.addEventListener('mouseleave', function () {
      if (!isPaused) startTimer();
    });
  }

  if (prevBtn) prevBtn.addEventListener('click', function () { prev(); startTimer(); });
  if (nextBtn) nextBtn.addEventListener('click', function () { next(); startTimer(); });

  // 触摸滑动（移动端）
  if (track) {
    track.addEventListener('touchstart', function (e) {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    track.addEventListener('touchend', function (e) {
      touchEndX = e.changedTouches[0].screenX;
      var diff = touchStartX - touchEndX;
      var minSwipe = 50;
      if (diff > minSwipe) next();
      else if (diff < -minSwipe) prev();
      touchStartX = 0;
      touchEndX = 0;
    }, { passive: true });
  }

  startTimer();
  goToSlide(0);

  // ========== 对话 ==========
  var chatDisplay = document.getElementById('chat-display');
  var chatMessages = document.getElementById('chat-messages');
  var chatWelcome = document.getElementById('chat-welcome');
  var chatInput = document.getElementById('chat-input');
  var sendBtn = document.getElementById('send-btn');
  var inputClear = document.getElementById('input-clear');
  var scrollToBottomBtn = document.getElementById('scroll-to-bottom');

  var autoScroll = true;

  function scrollChatToBottom(behavior) {
    if (!chatDisplay) return;
    chatDisplay.scrollTo({
      top: chatDisplay.scrollHeight,
      behavior: behavior || 'smooth'
    });
  }

  function checkScrollBottom() {
    if (!chatDisplay) return;
    var threshold = 60;
    var atBottom = chatDisplay.scrollHeight - chatDisplay.scrollTop - chatDisplay.clientHeight < threshold;
    autoScroll = atBottom;
    if (scrollToBottomBtn) {
      scrollToBottomBtn.classList.toggle('visible', !atBottom);
    }
  }

  if (chatDisplay) {
    chatDisplay.addEventListener('scroll', checkScrollBottom);
  }

  if (scrollToBottomBtn) {
    scrollToBottomBtn.addEventListener('click', function () {
      autoScroll = true;
      scrollChatToBottom('smooth');
      scrollToBottomBtn.classList.remove('visible');
    });
  }

  function addMessage(type, text) {
    if (chatWelcome) chatWelcome.classList.add('hidden');
    var wrap = document.createElement('div');
    wrap.className = 'msg msg-' + type;
    if (type === 'ai') {
      var body = document.createElement('div');
      body.className = 'msg-body';
      var lines = text.split('\n');
      lines.forEach(function (line) {
        var p = document.createElement('div');
        p.className = 'msg-line';
        p.textContent = line || '\u00A0';
        body.appendChild(p);
      });
      wrap.appendChild(body);
    } else {
      wrap.textContent = text;
    }
    chatMessages.appendChild(wrap);
    if (autoScroll) {
      requestAnimationFrame(function () {
        scrollChatToBottom('smooth');
      });
    } else {
      checkScrollBottom();
    }
    return wrap;
  }

  function addLoading() {
    var wrap = document.createElement('div');
    wrap.className = 'msg msg-ai msg-loading';
    wrap.setAttribute('aria-busy', 'true');
    wrap.innerHTML = '<span></span><span></span><span></span>';
    chatMessages.appendChild(wrap);
    if (autoScroll) scrollChatToBottom('smooth');
    return wrap;
  }

  function removeLoading(el) {
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  // TTS 接口：可页面内设置 window.API_BASE；未设置时：file:// 用 http://localhost:3000，否则同源
  var API_BASE = (typeof window !== 'undefined' && window.API_BASE !== undefined && window.API_BASE !== '')
    ? window.API_BASE
    : (typeof window !== 'undefined' && window.location.protocol === 'file:' ? 'http://localhost:3000' : '');

  function requestTTS(text, msgWrap) {
    if (!msgWrap || !text.trim()) return;
    var ttsEl = document.createElement('div');
    ttsEl.className = 'msg-tts';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'msg-tts-btn';
    btn.setAttribute('aria-label', '语音播放');
    btn.innerHTML = '<svg class="icon-speaker" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg> 合成语音';
    btn.disabled = true;
    ttsEl.appendChild(btn);
    msgWrap.appendChild(ttsEl);

    function setState(loading, err) {
      btn.disabled = !!loading;
      btn.textContent = loading ? '合成中…' : (err ? '语音合成失败' : '播放');
      if (err) btn.title = err;
    }

    fetch(API_BASE + '/api/tts/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.trim(), format: 'mp3', voice_type: 'BV701_streaming' })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.code !== undefined && data.code !== 0 && data.task_status === undefined) {
          setState(false, data.message || '提交失败');
          return;
        }
        var taskId = data.task_id;
        if (!taskId) {
          setState(false, data.message || '无 task_id');
          return;
        }
        setState(true);
        var pollCount = 0;
        var maxPoll = 120;
        function doPoll() {
          pollCount++;
          fetch(API_BASE + '/api/tts/query?task_id=' + encodeURIComponent(taskId))
            .then(function (r) { return r.json(); })
            .then(function (res) {
              if (res.task_status === 1 && res.audio_url) {
                setState(false);
                var audioUrl = res.audio_url;
                btn.innerHTML = '<svg class="icon-speaker" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg> 播放';
                btn.onclick = function () {
                  var audio = new Audio(API_BASE + '/api/tts/audio?url=' + encodeURIComponent(audioUrl));
                  audio.play().catch(function () {});
                };
                return;
              }
              if (res.task_status === 2) {
                setState(false, res.message || '合成失败');
                return;
              }
              if (pollCount < maxPoll) setTimeout(doPoll, 5000);
              else setState(false, '等待超时');
            })
            .catch(function () {
              if (pollCount < maxPoll) setTimeout(doPoll, 5000);
              else setState(false, '查询失败');
            });
        }
        setTimeout(doPoll, 3000);
      })
      .catch(function () {
        setState(false, '网络或服务未启动');
      });
  }

  // 模拟 AI 回复（可替换为真实 API）
  function mockAiReply(userText, callback) {
    var replies = [
      '你好，收到你的消息：「' + userText + '」。这是演示回复，可接入真实 AI 接口。',
      '感谢你的留言，我会尽快查看。当前为演示模式。',
      '已记录你的问题，稍后回复。'
    ];
    var delay = 800 + Math.random() * 700;
    setTimeout(function () {
      var idx = Math.floor(Math.random() * replies.length);
      callback(replies[idx]);
    }, delay);
  }

  function sendMessage() {
    var text = (chatInput.value || '').trim();
    if (!text) return;
    addMessage('user', text);
    chatInput.value = '';
    updateSendButton();
    autoScroll = true;
    var loadingEl = addLoading();
    mockAiReply(text, function (reply) {
      removeLoading(loadingEl);
      var msgWrap = addMessage('ai', reply);
      requestTTS(reply, msgWrap);
    });
  }

  function updateSendButton() {
    var hasText = (chatInput.value || '').trim().length > 0;
    sendBtn.classList.toggle('active', hasText);
  }

  if (chatInput) {
    chatInput.addEventListener('input', updateSendButton);
    chatInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });
  }

  if (sendBtn) {
    sendBtn.addEventListener('click', sendMessage);
  }

  if (inputClear) {
    inputClear.addEventListener('click', function () {
      chatInput.value = '';
      chatInput.focus();
      updateSendButton();
    });
  }

  updateSendButton();
})();
