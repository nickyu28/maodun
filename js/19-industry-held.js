        // 手持 3D 形状（作者 12-17：全部做）：选中的东西拿在右手上，形状就是地上掉的那个模型，按大小缩到手里拿得住。
        // 只在第三人称的小人身上画，不影响操作和存档。
        const HD = { cache: {}, key: null, mesh: null };
        function hdGeo(shape) {
            if (!HD.cache[shape]) {
                let g = indItemGeo(shape).clone(); g.computeBoundingBox();
                let b = g.boundingBox, w = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z, 0.01);
                let tool = /^(tool|broken):/.test(shape);
                let s = (tool ? 0.8 : 0.5) / w;   // 最长的一边：工具 0.8 米，别的 0.5 米
                g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);   // 底面放在手心
                g.scale(s, s, s); HD.cache[shape] = g;
            }
            return HD.cache[shape];
        }
        function hdSync() {
            let me = ind && ind.me; if (!me || !me.userData.arms) return;
            let k = ind.bag && typeof indSel === 'function' ? indSel() : null;
            if (!k || !IND_ITEMS[k]) k = null;
            if (k === HD.key && (!k || (HD.mesh && HD.mesh.parent))) return;
            if (HD.mesh) { if (HD.mesh.parent) HD.mesh.parent.remove(HD.mesh); if (HD.mesh.material) HD.mesh.material.dispose(); HD.mesh = null; }
            HD.key = k; if (!k) return;
            let shape = indItemShape(k), col = IND_ITEMS[k].col;
            if (/^(device|vehicle):|^house$/.test(shape)) col = 0xffffff;
            let m = new THREE.Mesh(hdGeo(shape), new THREE.MeshLambertMaterial({ vertexColors: true, color: col }));
            m.scale.setScalar(5);   // 小人是 0.2 倍，里面 5 个单位 = 1 米
            m.position.set(0, -2.2, 1.6); m.rotation.x = /^(tool|broken):/.test(shape) ? -0.9 : 0;
            me.userData.arms[1].add(m); HD.mesh = m;
        }
        (function () {
            let t0 = indTick;
            indTick = function (dt) { let r = t0.apply(this, arguments); if (ind && !ind.over) { try { hdSync(); } catch (e) { } } return r; };
        })();
