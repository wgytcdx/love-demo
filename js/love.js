/**
 * Created by 15267 on 2017/5/17.
 */
(function(window){

    var PETAL_PALETTE = [
        '#E63956',
        '#F06584',
        '#F694A8',
        '#FBC2CE',
        '#D94E6A',
        '#F7A88E'
    ];
    var TRUNK_COLOR = '#5E4339';
    var TRUNK_SHADOW = 'rgba(94, 67, 57, 0.28)';

    function random(min, max) {
        return min + Math.floor(Math.random() * (max - min + 1));
    }

    function randomFloat(min, max) {
        return min + Math.random() * (max - min);
    }

    function pickColor(palette) {
        return palette[Math.floor(Math.random() * palette.length)];
    }

    function bezier(cp, t) {
        var p1 = cp[0].mul((1 - t) * (1 - t));
        var p2 = cp[1].mul(2 * t * (1 - t));
        var p3 = cp[2].mul(t * t);
        return p1.add(p2).add(p3);
    }

    function inheart(x, y, r) {
        // x^2+(y-(x^2)^(1/3))^2 = 1
        // http://www.wolframalpha.com/input/?i=x%5E2%2B%28y-%28x%5E2%29%5E%281%2F3%29%29%5E2+%3D+1
        var nx = x / r;
        var ny = y / r;
        var a = nx * nx + ny * ny - 1;
        var z = a * a * a - nx * nx * ny * ny * ny;
        return z < 0;
    }

    Point = function(x, y) {
        this.x = x || 0;
        this.y = y || 0;
    };
    Point.prototype = {
        clone: function() {
            return new Point(this.x, this.y);
        },
        add: function(o) {
            var p = this.clone();
            p.x += o.x;
            p.y += o.y;
            return p;
        },
        sub: function(o) {
            var p = this.clone();
            p.x -= o.x;
            p.y -= o.y;
            return p;
        },
        div: function(n) {
            var p = this.clone();
            p.x /= n;
            p.y /= n;
            return p;
        },
        mul: function(n) {
            var p = this.clone();
            p.x *= n;
            p.y *= n;
            return p;
        }
    };

    Heart = function() {
        // x = 16 sin^3 t
        // y = 13 cos t - 5 cos 2t - 2 cos 3t - cos 4t
        var points = [], x, y, t;
        for (var i = 10; i < 30; i += 0.2) {
            t = i / Math.PI;
            x = 16 * Math.pow(Math.sin(t), 3);
            y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
            points.push(new Point(x, y));
        }
        this.points = points;
        this.length = points.length;
    };
    Heart.prototype = {
        get: function(i, scale) {
            return this.points[i].mul(scale || 1);
        }
    };

    Seed = function(tree, point, scale, color, hitRadius, showText) {
        this.tree = tree;

        scale = scale || 1;
        color = color || '#C83E52';

        this.heart = {
            point  : point,
            scale  : scale,
            baseScale: scale,
            color  : color,
            figure : new Heart()
        };

        this.cirle = {
            point  : point.clone(),
            scale  : scale,
            color  : color,
            radius : 5
        };

        this.hitRadius = hitRadius || 52;
        this.showText = showText !== false;
    };
    Seed.prototype = {
        draw: function(scaleMultiplier) {
            this.drawHeart(scaleMultiplier);
            if (this.showText) {
                this.drawText();
            }
        },
        addPosition: function(x, y) {
            this.cirle.point = this.cirle.point.add(new Point(x, y));
        },
        canMove: function() {
            return this.cirle.point.y < (this.tree.height + 20);
        },
        move: function(x, y) {
            this.clear();
            this.drawCirle();
            this.addPosition(x, y);
        },
        canScale: function() {
            return this.heart.scale > 0.2;
        },
        setHeartScale: function(scale) {
            this.heart.scale *= scale;
        },
        scale: function(scale) {
            this.clear();
            this.drawCirle();
            this.drawHeart();
            this.setHeartScale(scale);
        },
        drawHeart: function(scaleMultiplier) {
            var ctx = this.tree.ctx, heart = this.heart;
            var point = heart.point, color = heart.color,
                scale = heart.scale * (scaleMultiplier || 1);
            ctx.save();
            ctx.fillStyle = color;
            ctx.shadowColor = 'rgba(200, 62, 82, 0.28)';
            ctx.shadowBlur = 12;
            ctx.translate(point.x, point.y);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            for (var i = 0; i < heart.figure.length; i++) {
                var p = heart.figure.get(i, scale);
                ctx.lineTo(p.x, -p.y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        },
        drawCirle: function() {
            var ctx = this.tree.ctx, cirle = this.cirle;
            var point = cirle.point, color = cirle.color,
                scale = cirle.scale, radius = cirle.radius;
            ctx.save();
            ctx.fillStyle = color;
            ctx.translate(point.x, point.y);
            ctx.scale(scale, scale);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, radius, 0, 2 * Math.PI);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        },
        drawText: function() {
            var ctx = this.tree.ctx, heart = this.heart;
            var point = heart.point, color = heart.color,
                scale = heart.scale;
            ctx.save();
            ctx.strokeStyle = color;
            ctx.fillStyle = color;
            ctx.lineWidth = 1.5;
            ctx.translate(point.x, point.y);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(18 * scale, 18 * scale);
            ctx.lineTo(68 * scale, 18 * scale);
            ctx.stroke();

            ctx.font = '15px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
            ctx.fillText('click here', 22 * scale, 14 * scale);
            ctx.restore();
        },
        clear: function() {
            var ctx = this.tree.ctx, cirle = this.cirle;
            var point = cirle.point, scale = cirle.scale, radius = 48;
            var w = radius * scale;
            var h = radius * scale;
            ctx.clearRect(point.x - w, point.y - h, 4 * w, 4 * h);
        },
        hover: function(x, y) {
            var point = this.heart.point;
            var dx = x - point.x;
            var dy = y - point.y;
            return (dx * dx + dy * dy) <= (this.hitRadius * this.hitRadius);
        }
    };

    Footer = function(tree, width, height, speed, color) {
        this.tree = tree;
        this.point = new Point(tree.seed.heart.point.x, tree.height - height / 2);
        this.width = width;
        this.height = height;
        this.speed = speed || 2;
        this.color = color || TRUNK_COLOR;
        this.length = 0;
    };
    Footer.prototype = {
        draw: function() {
            var ctx = this.tree.ctx, point = this.point;
            var len = this.length / 2;

            ctx.save();
            ctx.strokeStyle = this.color;
            ctx.lineWidth = this.height;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.translate(point.x, point.y);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(len, 0);
            ctx.lineTo(-len, 0);
            ctx.stroke();
            ctx.restore();

            if (this.length < this.width) {
                this.length = Math.min(this.width, this.length + this.speed);
            }
        }
    };

    Tree = function(canvas, width, height, opt) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = width;
        this.height = height;
        this.opt = opt || {};
        this.dpr = this.opt.dpr || 1;
        this.offsetX = this.opt.offsetX || 0;
        this.offsetY = this.opt.offsetY || 0;
        this.trunkColor = this.opt.trunkColor || TRUNK_COLOR;
        this.petalPalette = this.opt.petalPalette || PETAL_PALETTE;

        this.record = {};

        this.initSeed();
        this.initFooter();
        this.initBranch();
        this.initBloom();
    };
    Tree.prototype = {
        applyTransform: function() {
            this.ctx.setTransform(
                this.dpr, 0,
                0, this.dpr,
                -this.offsetX * this.dpr,
                -this.offsetY * this.dpr
            );
        },

        clearAll: function() {
            this.ctx.save();
            this.ctx.setTransform(1, 0, 0, 1, 0, 0);
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.restore();
            this.applyTransform();
        },

        initSeed: function() {
            var seed = this.opt.seed || {};
            var x = seed.x !== undefined ? seed.x : this.width / 2;
            var y = seed.y !== undefined ? seed.y : this.height / 2;
            var point = new Point(x, y);
            var color = seed.color || '#C83E52';
            var scale = seed.scale || 1;
            var hitRadius = seed.hitRadius || 52;
            var showText = seed.showText !== false;

            this.seed = new Seed(this, point, scale, color, hitRadius, showText);
        },

        initFooter: function() {
            var footer = this.opt.footer || {};
            var width = footer.width || this.width;
            var height = footer.height || 5;
            var speed = footer.speed || 2;
            var color = footer.color || this.trunkColor;
            this.footer = new Footer(this, width, height, speed, color);
        },

        initBranch: function() {
            var branchs = this.opt.branch || [];
            this.branchs = [];
            this.addBranchs(branchs);
        },

        initBloom: function() {
            var bloom = this.opt.bloom || {};
            var cache = [],
                num = bloom.num || 500,
                width = bloom.width || this.width,
                height = bloom.height || this.height,
                figure = this.seed.heart.figure;
            var r = 240;
            for (var i = 0; i < num; i++) {
                cache.push(this.createBloom(width, height, r, figure));
            }
            this.blooms = [];
            this.bloomsCache = cache;
        },

        toDataURL: function(type) {
            return this.canvas.toDataURL(type);
        },

        draw: function(k, overrideX, overrideY) {
            var s = this, ctx = s.ctx;
            var rec = s.record[k];
            if (!rec) {
                return;
            }
            var x = overrideX !== undefined ? overrideX : rec.point.x;
            var y = overrideY !== undefined ? overrideY : rec.point.y;

            ctx.save();
            ctx.drawImage(
                rec.canvas,
                0, 0, rec.canvas.width, rec.canvas.height,
                x, y, rec.width, rec.height
            );
            ctx.restore();
        },

        addBranch: function(branch) {
            this.branchs.push(branch);
        },

        addBranchs: function(branchs){
            var s = this, b, p1, p2, p3, r, l, c;
            for (var i = 0; i < branchs.length; i++) {
                b = branchs[i];
                p1 = new Point(b[0], b[1]);
                p2 = new Point(b[2], b[3]);
                p3 = new Point(b[4], b[5]);
                r = b[6];
                l = b[7];
                c = b[8];
                s.addBranch(new Branch(s, p1, p2, p3, r, l, c));
            }
        },

        removeBranch: function(branch) {
            var branchs = this.branchs;
            for (var i = 0; i < branchs.length; i++) {
                if (branchs[i] === branch) {
                    branchs.splice(i, 1);
                    break;
                }
            }
        },

        canGrow: function() {
            return !!this.branchs.length;
        },
        grow: function() {
            var branchs = this.branchs;
            for (var i = 0; i < branchs.length; i++) {
                var branch = branchs[i];
                if (branch) {
                    branch.grow();
                }
            }
        },

        addBloom: function (bloom) {
            this.blooms.push(bloom);
        },

        removeBloom: function (bloom) {
            var blooms = this.blooms;
            for (var i = 0; i < blooms.length; i++) {
                if (blooms[i] === bloom) {
                    blooms.splice(i, 1);
                    break;
                }
            }
        },

        createBloom: function(width, height, radius, figure, color, alpha, angle, scale, place, speed) {
            var x, y;
            while (true) {
                x = random(20, width - 20);
                y = random(20, height - 20);
                if (inheart(x - width / 2, height - (height - 40) / 2 - y, radius)) {
                    return new Bloom(this, new Point(x, y), figure, color, alpha, angle, scale, place, speed);
                }
            }
        },

        canFlower: function() {
            return !!(this.blooms.length || this.bloomsCache.length);
        },
        flower: function(num) {
            var s = this, blooms = s.bloomsCache.splice(0, num);
            for (var i = 0; i < blooms.length; i++) {
                s.addBloom(blooms[i]);
            }
            blooms = s.blooms;
            for (var j = blooms.length - 1; j >= 0; j--) {
                blooms[j].flower();
            }
        },

        snapshot: function(k, x, y, width, height) {
            var dpr = this.dpr;
            var off = document.createElement('canvas');
            off.width = Math.max(1, Math.round(width * dpr));
            off.height = Math.max(1, Math.round(height * dpr));
            var offCtx = off.getContext('2d');

            var sx = (x - this.offsetX) * dpr;
            var sy = (y - this.offsetY) * dpr;
            var sw = width * dpr;
            var sh = height * dpr;

            offCtx.drawImage(this.canvas, sx, sy, sw, sh, 0, 0, off.width, off.height);

            this.record[k] = {
                canvas: off,
                point: new Point(x, y),
                width: width,
                height: height
            };
        },
        setSpeed: function(k, speed) {
            this.record[k || "move"].speed = speed;
        },
        move: function(k, x, y) {
            var s = this, ctx = s.ctx;
            var rec = s.record[k || "move"];
            var point = rec.point,
                speed = rec.speed || 10,
                width = rec.width,
                height = rec.height;

            var nx = point.x + speed < x ? point.x + speed : x;
            var ny = point.y + speed < y ? point.y + speed : y;

            ctx.save();
            ctx.clearRect(point.x - 2, point.y - 2, width + 4, height + 4);
            ctx.drawImage(
                rec.canvas,
                0, 0, rec.canvas.width, rec.canvas.height,
                nx, ny, width, height
            );
            ctx.restore();

            rec.point = new Point(nx, ny);
            rec.speed = Math.max(2, speed * 0.95);

            return nx < x || ny < y;
        },

        jump: function(originShiftX) {
            var s = this, blooms = s.blooms;
            if (blooms.length) {
                for (var i = blooms.length - 1; i >= 0; i--) {
                    blooms[i].jump();
                }
            }
            if ((blooms.length && blooms.length < 3) || !blooms.length) {
                var bloom = this.opt.bloom || {},
                    width = bloom.width || this.width,
                    height = bloom.height || this.height,
                    figure = this.seed.heart.figure;
                var r = 240;
                var shift = originShiftX !== undefined ? originShiftX : (width / 2);
                var count = random(1, 2);
                for (var j = 0; j < count; j++) {
                    var targetMin = shift === 0 ? 120 : -100;
                    var targetMax = shift === 0 ? 920 : 620;
                    var newBloom = this.createBloom(
                        width, height, r, figure,
                        null, randomFloat(0.65, 0.95), null, randomFloat(0.85, 1.15),
                        new Point(random(targetMin, targetMax), height + 60),
                        random(180, 280)
                    );
                    newBloom.point.x += shift / 2;
                    blooms.push(newBloom);
                }
            }
        }
    };

    Branch = function(tree, point1, point2, point3, radius, length, branchs) {
        this.tree = tree;
        this.point1 = point1;
        this.point2 = point2;
        this.point3 = point3;
        this.radius = radius;
        this.length = length || 100;
        this.len = 0;
        this.t = 1 / (this.length - 1);
        this.branchs = branchs || [];
    };

    Branch.prototype = {
        grow: function() {
            var s = this, p;
            if (s.len <= s.length) {
                p = bezier([s.point1, s.point2, s.point3], s.len * s.t);
                s.draw(p);
                s.len += 1;
                s.radius = Math.max(0.85, s.radius * 0.975);
            } else {
                s.tree.removeBranch(s);
                s.tree.addBranchs(s.branchs);
            }
        },
        draw: function(p) {
            var s = this;
            var ctx = s.tree.ctx;
            ctx.save();
            ctx.beginPath();
            ctx.fillStyle = s.tree.trunkColor || TRUNK_COLOR;
            ctx.shadowColor = TRUNK_SHADOW;
            ctx.shadowBlur = 2;
            ctx.moveTo(p.x, p.y);
            ctx.arc(p.x, p.y, s.radius, 0, 2 * Math.PI);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
    };

    Bloom = function(tree, point, figure, color, alpha, angle, scale, place, speed) {
        this.tree = tree;
        this.point = point;
        this.color = color || pickColor(tree.petalPalette || PETAL_PALETTE);
        this.alpha = alpha || randomFloat(0.55, 0.92);
        this.angle = angle || randomFloat(0, Math.PI * 2);
        this.scale = scale || 0.1;
        this.place = place;
        this.speed = speed;

        this.figure = figure;
    };
    Bloom.prototype = {
        setFigure: function(figure) {
            this.figure = figure;
        },
        flower: function() {
            var s = this;
            s.draw();
            s.scale += 0.1;
            if (s.scale > 1) {
                s.tree.removeBloom(s);
            }
        },
        draw: function() {
            var s = this, ctx = s.tree.ctx, figure = s.figure;

            ctx.save();
            ctx.fillStyle = s.color;
            ctx.globalAlpha = s.alpha;
            ctx.translate(s.point.x, s.point.y);
            ctx.scale(s.scale, s.scale);
            ctx.rotate(s.angle);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            for (var i = 0; i < figure.length; i++) {
                var p = figure.get(i);
                ctx.lineTo(p.x, -p.y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        },
        jump: function() {
            var s = this, height = s.tree.height;

            if (s.point.x < -40 || s.point.y > height + 30) {
                s.tree.removeBloom(s);
            } else {
                s.draw();
                var divisor = Math.max(1, s.speed);
                s.point = s.place.sub(s.point).div(divisor).add(s.point);
                s.angle += 0.045;
                s.speed = Math.max(1, s.speed - 1);
            }
        }
    };

    window.random = random;
    window.bezier = bezier;
    window.Point = Point;
    window.Tree = Tree;

})(window);
