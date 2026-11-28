/**
 * Created by 15267 on 2017/5/17.
 */
/*
 * http://love.hackerzhou.me
 */

(function($) {
    $.fn.typewriter = function(action, options) {
        var opts = (typeof action === 'object' && action !== null) ? action : (options || {});

        this.each(function() {
            var $ele = $(this);
            var state = $ele.data('typewriterState');

            if (!state) {
                state = {
                    fullHtml: $ele.html(),
                    timer: null,
                    progress: 0,
                    done: false
                };
                $ele.data('typewriterState', state);
            }

            if (action === 'stop') {
                if (state.timer) {
                    clearInterval(state.timer);
                    state.timer = null;
                }
                $ele.removeClass('is-typing');
                return;
            }

            if (action === 'finish') {
                if (state.timer) {
                    clearInterval(state.timer);
                    state.timer = null;
                }
                state.progress = state.fullHtml.length;
                state.done = true;
                $ele.html(state.fullHtml).removeClass('is-typing');
                if (typeof state.onComplete === 'function') {
                    state.onComplete();
                }
                return;
            }

            if (state.timer) {
                clearInterval(state.timer);
                state.timer = null;
            }

            var str = state.fullHtml;
            var speed = opts.speed || 55;
            state.progress = 0;
            state.done = false;
            state.onComplete = opts.onComplete || null;

            $ele.html('').addClass('is-typing');

            state.timer = setInterval(function() {
                var current = str.substr(state.progress, 1);
                if (current === '<') {
                    var closeIdx = str.indexOf('>', state.progress);
                    state.progress = closeIdx !== -1 ? closeIdx + 1 : str.length;
                } else {
                    state.progress++;
                }
                $ele.html(str.substring(0, state.progress));
                if (state.progress >= str.length) {
                    clearInterval(state.timer);
                    state.timer = null;
                    state.done = true;
                    $ele.removeClass('is-typing');
                    if (typeof state.onComplete === 'function') {
                        state.onComplete();
                    }
                }
            }, speed);
        });
        return this;
    };
})(jQuery);

function padZero(num) {
    return num < 10 ? ('0' + num) : String(num);
}

function timeElapse(date) {
    var totalSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    var days = Math.floor(totalSeconds / 86400);
    var remain = totalSeconds % 86400;
    var hours = padZero(Math.floor(remain / 3600));
    remain = remain % 3600;
    var minutes = padZero(Math.floor(remain / 60));
    var seconds = padZero(remain % 60);

    var result =
        '<div class="time-unit"><span class="digit">' + days + '</span><span class="unit">天</span></div>' +
        '<div class="time-unit"><span class="digit">' + hours + '</span><span class="unit">小时</span></div>' +
        '<div class="time-unit"><span class="digit">' + minutes + '</span><span class="unit">分钟</span></div>' +
        '<div class="time-unit"><span class="digit">' + seconds + '</span><span class="unit">秒</span></div>';
    $("#clock").html(result);
}
