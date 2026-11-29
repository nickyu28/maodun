        // ══ 猫盾工业三个存档位：悠闲、硬核、荒野，各开各的存档，互不影响（作者 11-29）══
        // 键：悠闲 pc_、硬核 ph_、荒野 w_；老的 p_ 存档不动，第一次选悠闲或硬核时，规则对得上的老存档当作这个位的存档（复制过来，老的留着）。
        // 冒烟网址带 notut=1 时默认走老流程（indEnter 直接进、键用 p_），旧检查不动；?slots=1 打开选存档位
        const IND_SLOTS_ON = /[?&]slots=1/.test(location.search) || !/[?&]notut\b/.test(location.search);
        function indSlotInfo(cb) {
            let id = gState.id || 'guest', out = {};
            indDb(function (db) {
                if (!db) { cb(out); return; }
                let keys = ['pc_', 'ph_', 'p_', 'w_'], left = keys.length, fin = function () { if (--left <= 0) { try { db.close(); } catch (e) { } cb(out); } };
                keys.forEach(function (k) {
                    try { let q = db.transaction(IND_STORE, 'readonly').objectStore(IND_STORE).get(k + id); q.onsuccess = function () { out[k] = q.result || null; fin(); }; q.onerror = function () { fin(); }; } catch (e) { fin(); }
                });
            });
        }
        function indSlotDesc(o, rule) { return !o || (rule && o.rule !== rule) ? '新世界' : '有存档'; }
        function indSlotPick() {
            if (ind) return;
            indSlotInfo(function (I) {
                let c = indSlotDesc(I.pc_ || (I.p_ && I.p_.rule === 'casual' ? I.p_ : null)), h = indSlotDesc(I.ph_ || (I.p_ && I.p_.rule === 'hard' ? I.p_ : null)), w = I.w_ ? '有存档' : '新世界';
                showSysModal('猫盾工业：选存档', '悠闲：' + c + '。　　硬核：' + h + '。　　荒野：' + w + '。　　三个存档各开各的，互不影响。', [
                    { label: '悠闲', color: '#43a047', onClick: function () { indSlotStart('casual'); } },
                    { label: '硬核', color: '#d84315', onClick: function () { indSlotStart('hard'); } },
                    { label: '荒野', color: '#37474f', onClick: function () { indSlotStart('wild'); } }
                ]);
            });
        }
        function indSlotStart(slot) {
            if (ind) return;
            IND_SLOT = slot; indEnter();
            if (slot === 'wild') {
                let t = setInterval(function () { if (!ind) { clearInterval(t); return; } if (!ind.loading) { clearInterval(t); wlEnter(); } }, 100);
            }
        }
        (function () {
            let x0 = indExit;
            indExit = function () { let r = x0.apply(this, arguments); IND_SLOT = null; return r; };   // 存档键在 indSave 开头就记下了，这里放心清
        })();
