/**
 * Created by WGY on 2017/6/6.
 */
(function($) {
    // 不同洪号对应的场次模拟数据（实时流量 / 计算流量 / 降雨均为数值数组）
    var FLOOD_PRESETS = {
        '2005麦莎台风': {
            start: '2005-08-05',
            end: '2005-08-07',
            step: '8h',
            desc: '降雨集中，土壤湿度大',
            peakFlow: 988,
            peakTime: '2005-08-06 08:00',
            realtime: [65, 59, 82, 96, 74, 55, 40],
            computed: [58, 62, 78, 92, 71, 52, 38],
            rainfall: [18, 42, 68, 54, 29, 14, 6]
        },
        '2012海葵台风': {
            start: '2012-08-07',
            end: '2012-08-10',
            step: '12h',
            desc: '台风倒槽持续强降水，峰高量大',
            peakFlow: 1142,
            peakTime: '2012-08-08 16:00',
            realtime: [42, 68, 95, 114, 88, 61, 39],
            computed: [45, 70, 91, 108, 84, 59, 36],
            rainfall: [26, 58, 82, 46, 22, 11, 5]
        },
        '2016尼伯特台风': {
            start: '2016-07-09',
            end: '2016-07-11',
            step: '8h',
            desc: '短历时强降雨，汇流迅速',
            peakFlow: 836,
            peakTime: '2016-07-10 04:00',
            realtime: [35, 54, 84, 72, 51, 36, 25],
            computed: [32, 58, 80, 69, 49, 34, 24],
            rainfall: [22, 64, 48, 25, 12, 6, 3]
        },
        '2019利奇马台风': {
            start: '2019-08-09',
            end: '2019-08-12',
            step: '12h',
            desc: '双峰型降雨过程，退水较缓',
            peakFlow: 1265,
            peakTime: '2019-08-10 20:00',
            realtime: [48, 86, 79, 126, 104, 73, 52],
            computed: [50, 82, 76, 121, 99, 70, 49],
            rainfall: [34, 76, 44, 88, 38, 19, 9]
        }
    };

    // 不同模型的计算流量轻微偏移系数，体现切换联动
    var MODEL_FACTORS = {
        '新安江模型': 1.0,
        '萨克拉门托模型': 0.96,
        '水箱模型': 1.04,
        'TOPMODEL': 0.93
    };

    var REGION_FACTORS = {
        '太湖流域': 1.0,
        '钱塘江流域': 1.08,
        '淮河中游': 0.92,
        '长江下游': 1.12
    };

    var state = {
        model: '新安江模型',
        region: '太湖流域',
        flood: '2005麦莎台风',
        tab: 'params',
        action: '初始变量',
        visibleSeries: [true, true, true]
    };

    var toastTimer = null;

    function parseIsoDate(str) {
        if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) {
            return null;
        }
        var parts = str.split('-');
        return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    }

    function formatShortDate(date) {
        var m = date.getMonth() + 1;
        var d = date.getDate();
        return (m < 10 ? '0' + m : m) + '-' + (d < 10 ? '0' + d : d);
    }

    function buildDateLabels(startStr, endStr, count) {
        var start = parseIsoDate(startStr);
        var end = parseIsoDate(endStr);
        var labels = [];
        if (!start || !end || end < start) {
            return ['08-05 00时', '08-05 08时', '08-05 16时', '08-06 00时', '08-06 08时', '08-06 16时', '08-07 00时'];
        }
        var startMs = start.getTime();
        var spanMs = Math.max(24 * 3600 * 1000, end.getTime() - startMs);
        for (var i = 0; i < count; i++) {
            var dt = new Date(startMs + (spanMs * i) / (count - 1));
            var hh = dt.getHours();
            var hhText = (hh < 10 ? '0' + hh : hh) + '时';
            labels.push(formatShortDate(dt) + ' ' + hhText);
        }
        return labels;
    }

    function scaleArray(arr, factor) {
        return arr.map(function(val) {
            return Math.round(val * factor);
        });
    }

    function showToast(message) {
        var $toast = $('#toast');
        if (toastTimer) {
            clearTimeout(toastTimer);
        }
        $toast
            .html('<span class="toast-icon" aria-hidden="true">&#10003;</span><span>' + message + '</span>')
            .prop('hidden', false);

        requestAnimationFrame(function() {
            $toast.addClass('is-visible');
        });

        toastTimer = setTimeout(function() {
            $toast.removeClass('is-visible');
            setTimeout(function() {
                $toast.prop('hidden', true);
            }, 220);
        }, 2500);
    }

    function updateDurationAndValidation() {
        var startStr = $('#startDate').val();
        var endStr = $('#endDate').val();
        var start = parseIsoDate(startStr);
        var end = parseIsoDate(endStr);
        var $dateGroups = $('.ct2 .input-group.date');
        var $error = $('#dateError');

        if (start && end && end < start) {
            $dateGroups.addClass('is-invalid');
            $error.text('结束时间不能早于开始时间，请重新选择。').prop('hidden', false);
            return false;
        }

        $dateGroups.removeClass('is-invalid');
        $error.prop('hidden', true).text('');

        if (start && end) {
            var diffHours = Math.max(24, Math.round((end.getTime() - start.getTime()) / 3600000));
            $('#durationVal').text(diffHours + 'h');
            $('#stepVal').text(Math.max(4, Math.round(diffHours / 6)) + 'h');
        }
        return true;
    }

    function getCurrentChartData() {
        var preset = FLOOD_PRESETS[state.flood] || FLOOD_PRESETS['2005麦莎台风'];
        var modelFactor = MODEL_FACTORS[state.model] || 1.0;
        var regionFactor = REGION_FACTORS[state.region] || 1.0;

        var realtimeData = scaleArray(preset.realtime, regionFactor);
        var computedData = scaleArray(preset.computed, regionFactor * modelFactor);
        var rainfallData = preset.rainfall.slice();

        var allSeries = [
            {
                fillColor: 'transparent',
                strokeColor: '#E5484D',
                pointColor: '#E5484D',
                pointStrokeColor: '#FFFFFF',
                data: realtimeData
            },
            {
                fillColor: 'transparent',
                strokeColor: '#16A34A',
                pointColor: '#16A34A',
                pointStrokeColor: '#FFFFFF',
                data: computedData
            },
            {
                fillColor: 'transparent',
                strokeColor: '#2E90FA',
                pointColor: '#2E90FA',
                pointStrokeColor: '#FFFFFF',
                data: rainfallData
            }
        ];

        var activeDatasets = [];
        for (var i = 0; i < allSeries.length; i++) {
            if (state.visibleSeries[i]) {
                activeDatasets.push(allSeries[i]);
            }
        }

        // 避免全部关闭导致 Chart.js v0.2 空数组报错
        if (!activeDatasets.length) {
            activeDatasets.push(allSeries[0]);
            state.visibleSeries[0] = true;
            $('.legend-item[data-series="0"]').addClass('is-active').attr('aria-pressed', 'true');
        }

        return {
            labels: buildDateLabels($('#startDate').val(), $('#endDate').val(), realtimeData.length),
            datasets: activeDatasets,
            peakFlow: Math.round(preset.peakFlow * regionFactor),
            peakTime: preset.peakTime
        };
    }

    var chartOptions = {
        scaleStartValue: 0,
        scaleLineColor: '#D0D7E2',
        scaleLineWidth: 1,
        scaleShowLabels: true,
        scaleLabel: '<%=value%>',
        scaleFontFamily: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif',
        scaleFontSize: 12,
        scaleFontStyle: 'normal',
        scaleFontColor: '#667085',
        scaleShowGridLines: true,
        scaleGridLineColor: '#EAECF0',
        scaleGridLineWidth: 1,
        bezierCurve: true,
        pointDot: true,
        pointDotRadius: 4,
        pointDotStrokeWidth: 1.5,
        datasetStroke: true,
        datasetStrokeWidth: 2.5,
        datasetFill: false,
        animation: true,
        animationSteps: 36,
        animationEasing: 'easeOutQuart',
        onAnimationComplete: null
    };

    function renderChart(animate) {
        var canvas = document.getElementById('myChart');
        if (!canvas || !canvas.getContext) {
            return;
        }
        var wrap = canvas.parentElement;
        var width = Math.max(260, Math.floor(wrap.clientWidth));
        var height = Math.max(260, Math.floor(wrap.clientHeight));

        // 重置画布尺寸与 style，避免 Chart.js v0.2 重复乘以 devicePixelRatio
        canvas.style.width = '';
        canvas.style.height = '';
        canvas.width = width;
        canvas.height = height;

        var data = getCurrentChartData();
        $('#peakFlowVal').text(data.peakFlow);
        $('#peakTimeVal').text(data.peakTime);

        var opts = $.extend({}, chartOptions, {
            animation: animate !== false,
            scaleFontSize: width < 460 ? 10 : 12
        });

        var ctx = canvas.getContext('2d');
        window.myLine = new Chart(ctx).Line({
            labels: data.labels,
            datasets: data.datasets
        }, opts);
    }

    function applyFloodPreset(floodName) {
        var preset = FLOOD_PRESETS[floodName];
        if (!preset) {
            return;
        }
        $('#startDate').val(preset.start);
        $('#endDate').val(preset.end);
        $('#descVal').text(preset.desc);
        $('#stepVal').text(preset.step);
        $('.form_datetime').datetimepicker('update');
        updateDurationAndValidation();
    }

    function updateActionStatus() {
        var tabLabel = state.tab === 'params' ? '模型常数' : '模拟计算';
        $('#actionStatus').text('当前操作：' + tabLabel + ' · ' + state.action);
    }

    // 1. 下拉菜单选择回显与数据联动
    $('.ct1 .dropdown-menu').on('click', 'a', function(e) {
        e.preventDefault();
        var $item = $(this);
        var value = $item.data('value') || $.trim($item.text());
        var $dropdown = $item.closest('.dropdown');
        var field = $dropdown.data('field');

        $dropdown.find('.dropdown-value').text(value);
        $item.parent().addClass('is-selected').siblings().removeClass('is-selected');

        state[field] = value;
        if (field === 'flood') {
            applyFloodPreset(value);
        }
        renderChart(true);
    });

    // 2. Tab 切换（修复原反置逻辑，并切换对应功能按钮组）
    $('.ct3_tabBtn').on('click', '.tab-btn', function() {
        var $btn = $(this);
        var tab = $btn.data('tab');
        if (tab === state.tab) {
            return;
        }
        state.tab = tab;

        $btn.addClass('is-active').attr('aria-selected', 'true')
            .siblings('.tab-btn').removeClass('is-active').attr('aria-selected', 'false');

        $('#panel-params').prop('hidden', tab !== 'params');
        $('#panel-sim').prop('hidden', tab !== 'sim');

        var $activeChip = $('#panel-' + tab + ' .action-chip.is-active').first();
        if ($activeChip.length) {
            state.action = $activeChip.data('action') || $.trim($activeChip.text());
        }
        updateActionStatus();
    });

    // 3. 功能操作按钮切换与反馈
    $('.ct3_body').on('click', '.action-chip', function() {
        var $chip = $(this);
        $chip.addClass('is-active').siblings('.action-chip').removeClass('is-active');
        state.action = $chip.data('action') || $.trim($chip.text());
        updateActionStatus();
        renderChart(true);
    });

    // 4. 结束保存按钮：加载态防连点 + 非阻塞 Toast 提示
    $('#saveBtn').on('click', function() {
        var $btn = $(this);
        if (!updateDurationAndValidation()) {
            showToast('请先修正起止时间范围后再保存');
            return;
        }
        $btn.prop('disabled', true).text('保存中...');
        setTimeout(function() {
            $btn.prop('disabled', false).text('结束保存');
            showToast('已保存「' + state.flood + '」设置与计算结果');
        }, 320);
    });

    // 5. 图例交互：点击切换曲线显隐
    $('.explain').on('click', '.legend-item', function() {
        var $item = $(this);
        var idx = Number($item.data('series'));
        state.visibleSeries[idx] = !state.visibleSeries[idx];
        $item.toggleClass('is-active', state.visibleSeries[idx])
            .attr('aria-pressed', state.visibleSeries[idx] ? 'true' : 'false');
        renderChart(false);
    });

    // 6. 日期选择器配置（按日选择 minView: 2，去除多余上下午选项与重复 linkField）
    $('.form_datetime').datetimepicker({
        language: 'zh-CN',
        format: 'yyyy-mm-dd',
        pickerPosition: 'bottom-left',
        weekStart: 1,
        todayBtn: 1,
        autoclose: 1,
        todayHighlight: 1,
        startView: 2,
        minView: 2,
        forceParse: 0,
        showMeridian: 0
    }).on('changeDate', function() {
        if (updateDurationAndValidation()) {
            renderChart(false);
        }
    });

    // 7. 窗口尺寸变化防抖重绘图表，并收起已打开的日期浮层
    var resizeTimer = null;
    $(window).on('resize', function() {
        $('.form_datetime').datetimepicker('hide');
        if (resizeTimer) {
            clearTimeout(resizeTimer);
        }
        resizeTimer = setTimeout(function() {
            renderChart(false);
        }, 150);
    });

    // 初始化渲染
    $(function() {
        updateDurationAndValidation();
        updateActionStatus();
        renderChart(true);
    });
})(jQuery);
