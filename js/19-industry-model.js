        // 工业的模型只负责外观。消耗、碰撞、坐标和存档仍由各系统处理。
        const IND_DARK_METAL = 0x34434b, IND_EDGE_METAL = 0xbdcbd0, IND_BRASS = 0xe5bc70;
        const IND_ITEM_SHAPES = Object.fromEntries(Object.entries({
            ore: 'ilmenite anorthosite olivine kreep meteor_fe troilite rutile rock_hard rock_crack fluorite magnet',
            rock: 'stone flint sharp_flint', soil: 'dirt clay clay_fire regolith',
            powder: 'sand salt sulfur ash saltpeter gunpowder bonemeal flour k2so4 naoh yellowcake',
            coal: 'coal char charcoal', gem: 'diamond dry_ice ice',
            log: 'wood wood_dry', twig: 'twig handle', grass: 'grass cane', fabric: 'wool cotton yarn',
            spool: 'wire sigwire rope coil', sheet: 'paper map hide leather pleather plastic rubber bandage',
            brick: 'brick brick_fire stone_floor stone_wall', pane: 'glass_plate glass_block',
            liquid: 'oil gas_ng vent_ng gasoline kerosene latex resin goo glue asphalt',
            bottle: 'potion_speed potion_heal', flint: 'ember match lighter',
            wheel: 'wheel', chain: 'chain', seat: 'seat', motor: 'motor', chip: 'chip_auto',
            pipe: 'pipe', bone: 'bone', shell: 'coconut_shell', torch: 'torch bulb bulb_dead',
            switch: 'geiger compass', bell: 'bell', bellows: 'bellows fan',
            fire: 'campfire', trough: 'spout_brick spout_fire spout_iron',
            funnel: 'funnel_brick funnel_iron', tub: 'pond_lid',
            tank: 'lava_tank lava_tank_full cold_tank tank_lox tank_ln2 tank_lh2 tank_fuel',
            cell: 'battery battery_ni battery_li battery_burnt battery_rc battery_rc_full pellet_dep',
            rod: 'rod_dep rod_irr rod_spent', canister: 'uf6_dep plutonium nuclear_waste nuke',
            engine: 'eng_kero eng_kero_s eng_vac eng_h2', capsule: 'capsule fairing',
            charge: 'tnt', plate: 'scrap_dev sodium blade', morel: 'shroom'
        }).flatMap(function ([shape, keys]) {
            return keys.split(' ').map(function (key) { return [key, shape]; });
        }));

        function indItemShape(key) {
            let d = IND_ITEMS[key] || {};
            let bare = key.replace(/^broken_/, '').split('@')[0];
            let tool = tlKind(bare);
            if (!tool && /^shield(?:_|$)/.test(bare)) tool = 'shield';
            if (bare === 'tongs') tool = 'tongs';
            if (tool) return (bare !== key ? 'broken:' : 'tool:') + tool;
            if (d.dev && IND_DEVS[d.dev]) return 'device:' + d.dev;
            if (d.veh) return 'vehicle:' + d.veh;
            if (key === 'raft') return 'vehicle:raft';
            if (/^house_/.test(key)) return 'house';
            if (/^cook_/.test(key)) return 'furn:' + key.slice(5);
            if (/^chest(?:_|$)/.test(key)) return 'furn:chest';
            if (key === 'furn_bed' || key === 'furn_bench') return 'furn:' + key.slice(5);
            if (/^mold_/.test(key)) return 'mold';
            if (/^part_/.test(key)) return 'cast:' + key.split('_')[1];
            if (/^dust_/.test(key)) return 'powder';
            if (/^sapling/.test(key)) return 'sapling';
            if (/^cyl/.test(key) || d.cyl) return 'cylinder';
            let container = indContOf(key);
            if (container) return container.mat === 'jar' ? 'jar' : 'bucket';
            if (IND_ITEM_SHAPES[key]) return IND_ITEM_SHAPES[key];
            let kind = icKind(key, d);
            if (kind === 'wear') {
                if (/helm|hat/.test(key)) return 'helmet';
                if (/boots?|shoe/.test(key)) return 'boots';
                if (/pack|bag/.test(key)) return 'pack';
                if (/pants|legs/.test(key)) return 'pants';
                if (/scarf/.test(key)) return 'scarf';
                return 'vest';
            }
            if (kind === 'food') {
                if (/meat|roast/.test(key)) return 'steak';
                if (/fish/.test(key)) return 'fish';
                if (/bread|bake/.test(key)) return 'loaf';
                if (/potato|radish/.test(key)) return 'root';
                if (/tomato|pumpkin|cabbage/.test(key)) return 'fruit';
                if (/coconut/.test(key)) return 'shell';
                if (/wheat|corn/.test(key)) return 'grain';
                return 'ration';
            }
            return kind === 'other' || kind === 'tool' ? 'component' : kind;
        }

        // 物品用浅色顶面和深色边缘。放在一起时，形状和材质都能帮助辨认。
        function indItemGeo(shape) {
            if (shape.startsWith('device:')) return indDeviceGeo(shape.slice(7)).scale(0.72, 0.72, 0.72);
            if (shape.startsWith('furn:')) return indFurnitureGeo(shape.slice(5), 0xdecdbc).scale(0.76, 0.62, 0.76);
            if (shape.startsWith('vehicle:')) return indVehicleGeo(shape.slice(8), 0xbfd0c4).scale(0.34, 0.34, 0.34);
            let light = 0xfaf5e5, mid = 0xe0ded6, edge = 0x868b89, dark = 0x535e63;
            return maModelGeo(function (p) {
                let sub = shape.split(':');
                if (sub.length > 1) {
                    let tool = sub[1], shortened = sub[0] !== 'tool';
                    if (tool !== 'shield' && tool !== 'shears' && tool !== 'tongs' && sub[0] !== 'cast') {
                        p.tube(0x998877, 0, shortened ? 0.22 : 0.28, 0, 0.055, 0.07, shortened ? 0.3 : 0.52);
                        p.tube(edge, 0, 0.12, 0, 0.073, 0.075, 0.13);
                    }
                    let y = shortened ? 0.39 : 0.56;
                    if (tool === 'pick') {
                        p.box(light, 0, y, 0, 0.57, 0.13, 0.18);
                        [-1, 1].forEach(function (s) { p.box(mid, s * 0.28, y - 0.05, 0, 0.15, 0.10, 0.15, 0, -s * 0.54); });
                    } else if (tool === 'hammer') {
                        p.box(mid, 0, y, 0, 0.48, 0.22, 0.23);
                        [-1, 1].forEach(function (s) { p.box(light, s * 0.22, y, 0, 0.09, 0.24, 0.26); });
                    } else if (tool === 'axe') {
                        p.box(edge, -0.09, y, 0, 0.29, 0.13, 0.16);
                        p.oval(light, 0.14, y, 0, 0.51, 0.4, 0.19, 0, -0.22);
                    } else if (tool === 'shovel') {
                        p.tube(light, 0, y, 0, 0.20, 0.095, 0.27, 0, Math.PI, 5);
                        p.box(mid, 0, y - 0.10, 0, 0.29, 0.065, 0.16);
                    } else if (tool === 'knife') {
                        p.box(edge, 0, y - 0.11, 0, 0.31, 0.06, 0.13);
                        p.oval(light, 0.045, y + 0.08, 0, 0.27, 0.46, 0.12, 0, -0.34);
                    } else if (tool === 'shears' || tool === 'tongs') {
                        [-1, 1].forEach(function (s) {
                            p.box(light, s * 0.082, 0.37, 0, 0.072, 0.53, 0.095, 0, -s * 0.35);
                            if (tool === 'shears') p.hoop(edge, s * 0.16, 0.16, 0, 0.088, 0.022, 0);
                            else p.box(edge, -s * 0.056, 0.62, 0, 0.115, 0.08, 0.11);
                        });
                        p.tube(dark, 0, 0.37, 0.06, 0.043, 0.043, 0.075, Math.PI / 2);
                    } else if (tool === 'shield') {
                        p.tube(edge, 0, 0.35, 0, 0.37, 0.37, 0.12, Math.PI / 2, 0, 6);
                        p.tube(mid, 0, 0.35, 0.075, 0.31, 0.31, 0.04, Math.PI / 2, 0, 6);
                        p.oval(light, 0, 0.35, 0.14, 0.23, 0.23, 0.19);
                    } else {
                        p.box(light, 0, y + 0.08, 0, 0.19, 0.31, 0.13);
                    }
                    return;
                }
                switch (shape) {
                    case 'ore': case 'rock': case 'coal': case 'soil': case 'powder': case 'gem': {
                        let gem = shape === 'gem', heap = shape === 'powder' || shape === 'soil';
                        p.oval(mid, -0.08, heap ? 0.11 : 0.23, 0, 0.72, heap ? 0.30 : 0.65, 0.56, 0, 0.12);
                        p.oval(edge, 0.19, 0.11, 0.12, 0.38, 0.3, 0.38, 0, -0.18);
                        if (gem) p.tube(light, 0.07, 0.35, -0.07, 0.05, 0.18, 0.64, 0, 0.28, 5);
                        if (shape === 'ore') {
                            p.tube(light, -0.17, 0.34, 0.14, 0.05, 0.14, 0.24, 0, 0.45, 5);
                            p.oval(light, 0.16, 0.28, 0.13, 0.23, 0.21, 0.20);
                        }
                        if (shape === 'coal') p.oval(dark, 0.19, 0.21, -0.18, 0.42, 0.46, 0.38, 0, 0.33);
                        break;
                    }
                    case 'ingot': case 'hot':
                        p.tube(edge, 0, 0.12, 0, 0.30, 0.39, 0.24, 0, 0, 4);
                        p.box(light, 0, 0.25, 0, 0.48, 0.078, 0.27);
                        p.box(shape === 'hot' ? 0xffdb61 : mid, 0, 0.299, 0, 0.26, 0.025, 0.067);
                        break;
                    case 'log': case 'twig':
                        p.tube(edge, -0.04, 0.17, 0, shape === 'twig' ? 0.065 : 0.16, 0.17, 0.67, Math.PI / 2, 0.24);
                        p.tube(light, -0.04, 0.24, 0.32, 0.12, 0.13, 0.022, Math.PI / 2, 0.24);
                        p.tube(mid, 0.15, 0.14, -0.08, 0.075, 0.09, 0.52, Math.PI / 2, -0.12);
                        break;
                    case 'grass': case 'grain': case 'seed': case 'sapling':
                        [-1, 0, 1].forEach(function (s) {
                            let height = shape === 'seed' ? 0.25 : 0.49 + 0.12 * (s === 0);
                            p.tube(edge, s * 0.10, height / 2, 0, 0.018, 0.045, height, 0, -s * 0.28, 5);
                            p.oval(light, s * 0.16, height, 0, 0.19, shape === 'sapling' ? 0.32 : 0.23, 0.13, 0, -s * 0.5);
                        });
                        break;
                    case 'fabric': case 'loaf': case 'steak': case 'ration':
                        p.oval(mid, 0, 0.21, 0, 0.73, 0.45, shape === 'steak' ? 0.40 : 0.63, 0, 0.16);
                        [-1, 0, 1].forEach(function (s) { p.oval(light, s * 0.15, 0.29, shape === 'steak' ? 0.095 : 0, 0.23, 0.17, 0.38, 0.15, -0.12); });
                        break;
                    case 'fruit': case 'root': case 'morel': case 'shell':
                        p.oval(mid, 0, 0.24, 0, shape === 'root' ? 0.36 : 0.62, 0.61, 0.53, 0, 0.24);
                        p.tube(edge, 0.09, 0.55, 0, 0.036, 0.077, 0.18, 0, 0.37);
                        if (shape === 'morel' || shape === 'shell') p.tube(light, 0, 0.46, 0, 0.2, 0.31, 0.20, 0, 0, 8);
                        else p.oval(light, 0.20, 0.59, 0, 0.27, 0.12, 0.16, 0, 0.44);
                        break;
                    case 'fish':
                        p.oval(mid, 0, 0.19, 0, 0.74, 0.33, 0.27);
                        p.tube(light, -0.38, 0.19, 0, 0.14, 0, 0.25, 0, -Math.PI / 2, 3);
                        p.oval(dark, 0.235, 0.23, 0.125, 0.065, 0.065, 0.035);
                        break;
                    case 'bucket': case 'jar':
                        p.tube(mid, 0, 0.25, 0, shape === 'jar' ? 0.19 : 0.28, 0.206, 0.48, 0, 0, 10);
                        p.hoop(light, 0, 0.49, 0, shape === 'jar' ? 0.18 : 0.26, 0.032, Math.PI / 2);
                        p.tube(dark, 0, 0.49, 0, 0.18, 0.18, 0.023, 0, 0, 9);
                        if (shape === 'bucket') p.hoop(edge, 0, 0.51, 0, 0.28, 0.019, 0);
                        else p.tube(light, 0, 0.56, 0, 0.155, 0.168, 0.095);
                        break;
                    case 'cylinder': case 'tank': case 'bottle': case 'canister': case 'liquid': case 'cell': case 'rod':
                    case 'torch': case 'engine': {
                        let radius = shape === 'rod' || shape === 'torch' ? 0.082 : shape === 'bottle' || shape === 'cell' ? 0.15 : 0.23;
                        let height = shape === 'rod' || shape === 'cylinder' || shape === 'torch' ? 0.65 : 0.43;
                        p.tube(mid, 0, height / 2, 0, radius * 0.97, radius, height, 0, 0, 10);
                        p.tube(edge, 0, 0.085, 0, radius * 1.07, radius * 1.07, 0.13);
                        p.tube(light, 0, height * 0.65, 0, radius * 1.04, radius * 1.04, 0.10);
                        p.tube(light, 0, height + 0.039, 0, radius * 0.48, radius * 0.77, 0.10);
                        if (shape === 'engine') p.tube(dark, 0, 0.10, 0, radius * 0.78, radius * 1.25, 0.14, 0, 0, 8);
                        break;
                    }
                    case 'capsule':
                        p.tube(mid, 0, 0.22, 0, 0.28, 0.29, 0.44, 0, 0, 8);
                        p.tube(light, 0, 0.59, 0, 0.06, 0.28, 0.33, 0, 0, 8);
                        p.box(dark, 0, 0.38, 0.27, 0.21, 0.16, 0.048);
                        break;
                    case 'sheet': case 'pane': case 'brick': case 'mold': case 'chip': case 'plate':
                        p.box(edge, 0, 0.08, 0, 0.65, 0.16, 0.46, 0, 0.08);
                        p.box(mid, -0.04, shape === 'brick' ? 0.23 : 0.17, 0, 0.55, shape === 'brick' ? 0.22 : 0.07, 0.42, 0, -0.06);
                        p.box(shape === 'pane' ? light : dark, 0, shape === 'brick' ? 0.342 : 0.225, 0, 0.42, 0.025, shape === 'mold' ? 0.14 : 0.28);
                        if (shape === 'chip') [-1, 1].forEach(function (s) { for (let n = -1; n <= 1; n++) p.box(light, s * 0.32, 0.11, n * 0.13, 0.16, 0.045, 0.065); });
                        break;
                    case 'spool': case 'wheel': case 'chain': case 'pipe':
                        if (shape === 'pipe') {
                            p.tube(edge, 0, 0.15, 0, 0.11, 0.11, 0.74, Math.PI / 2);
                            [-1, 1].forEach(function (s) { p.hoop(light, 0, 0.15, s * 0.36, 0.108, 0.033, 0); });
                        } else {
                            p.hoop(edge, 0, 0.26, 0, 0.22, 0.055, 0);
                            p.hoop(mid, 0, 0.26, 0.09, 0.22, 0.053, 0);
                            p.hoop(light, 0, 0.26, -0.08, 0.22, 0.039, 0);
                            if (shape === 'spool') p.tube(light, 0, 0.26, 0, 0.115, 0.115, 0.38, Math.PI / 2);
                            if (shape === 'chain') p.hoop(mid, 0.31, 0.22, 0, 0.14, 0.047, Math.PI / 3);
                        }
                        break;
                    case 'helmet': case 'boots': case 'vest': case 'pants': case 'scarf': case 'pack':
                        if (shape === 'helmet') {
                            p.oval(mid, 0, 0.24, 0, 0.64, 0.61, 0.62);
                            p.box(dark, 0, 0.22, 0.27, 0.52, 0.16, 0.14);
                        } else if (shape === 'boots' || shape === 'pants') {
                            [-1, 1].forEach(function (s) {
                                p.box(edge, s * 0.17, 0.12, 0.045, 0.29, 0.18, 0.54);
                                p.box(mid, s * 0.17, 0.29, -0.055, 0.26, shape === 'pants' ? 0.53 : 0.36, 0.31);
                            });
                            if (shape === 'pants') p.box(light, 0, 0.57, -0.06, 0.63, 0.12, 0.3);
                        } else if (shape === 'scarf') {
                            p.hoop(mid, 0, 0.19, 0, 0.24, 0.09, Math.PI / 2);
                            p.box(light, 0.22, 0.1, 0.26, 0.20, 0.11, 0.36);
                        } else {
                            p.box(mid, 0, 0.31, 0, 0.54, 0.52, shape === 'pack' ? 0.37 : 0.21);
                            p.box(edge, 0, 0.31, 0.18, 0.34, 0.27, 0.16);
                            [-1, 1].forEach(function (s) { p.box(light, s * 0.20, 0.39, 0.14, 0.075, 0.44, 0.09); });
                        }
                        break;
                    case 'house':
                        p.box(mid, 0, 0.25, 0, 0.64, 0.5, 0.56);
                        p.tube(edge, 0, 0.58, 0, 0.03, 0.48, 0.31, 0, 0, 4);
                        p.box(dark, 0, 0.14, 0.294, 0.19, 0.28, 0.045);
                        break;
                    case 'fire':
                        [-1, 1].forEach(function (s) { p.tube(edge, 0, 0.13, s * 0.13, 0.09, 0.09, 0.68, 0, Math.PI / 2); });
                        p.tube(light, 0, 0.39, 0, 0.02, 0.19, 0.47, 0, 0.14, 5);
                        break;
                    case 'trough': case 'tub': case 'funnel':
                        p.box(edge, 0, 0.12, 0, 0.61, 0.22, 0.53);
                        [-1, 1].forEach(function (s) { p.box(light, s * 0.29, 0.27, 0, 0.09, 0.18, 0.56); });
                        if (shape === 'funnel') p.tube(mid, 0, 0.42, 0, 0.34, 0.11, 0.26, 0, 0, 4);
                        break;
                    case 'bone':
                        p.tube(mid, 0, 0.13, 0, 0.065, 0.075, 0.54, 0, Math.PI / 2);
                        [-1, 1].forEach(function (s) { p.oval(light, s * 0.28, 0.15, 0, 0.21, 0.22, 0.31); });
                        break;
                    case 'bell':
                        p.tube(mid, 0, 0.25, 0, 0.13, 0.29, 0.37);
                        p.hoop(light, 0, 0.09, 0, 0.27, 0.03, Math.PI / 2);
                        p.hoop(edge, 0, 0.48, 0, 0.08, 0.022, 0);
                        break;
                    case 'switch': case 'flint': case 'charge': case 'seat': case 'motor': case 'bellows': case 'component':
                    default:
                        p.box(edge, 0, 0.14, 0, 0.57, 0.28, 0.46);
                        p.box(mid, 0, 0.31, 0, 0.49, 0.13, 0.39);
                        if (shape === 'seat') p.box(light, 0, 0.49, -0.16, 0.45, 0.32, 0.13, -0.12);
                        else if (shape === 'bellows') p.tube(light, 0, 0.20, 0.36, 0.065, 0.115, 0.31, Math.PI / 2);
                        else if (shape === 'motor') p.tube(light, 0, 0.27, 0.30, 0.16, 0.16, 0.32, Math.PI / 2);
                        else p.tube(light, 0, 0.40, 0, 0.13, 0.17, 0.09, 0, 0, 6);
                }
            });
        }

        function indModelBatch(cap, make) {
            return { cap: cap, make: make, meshes: new Map(), count: 0 };
        }
        function indModelBegin(batch) {
            indDummy();
            batch.count = 0;
            batch.meshes.forEach(function (mesh) { mesh.count = 0; });
        }
        function indModelPut(batch, key, color, x, y, z, ry, sx = 1, sy = sx, sz = sx) {
            if (batch.count >= batch.cap) return;
            let mesh = batch.meshes.get(key);
            if (!mesh) {
                mesh = indInst(batch.make(key), batch.cap);
                mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
                batch.meshes.set(key, mesh);
            }
            IND_DUMMY.position.set(x, y, z);
            IND_DUMMY.rotation.set(0, ry, 0);
            IND_DUMMY.scale.set(sx, sy, sz);
            IND_DUMMY.updateMatrix();
            mesh.setMatrixAt(mesh.count, IND_DUMMY.matrix);
            mesh.setColorAt(mesh.count++, IND_COL.setHex(color));
            batch.count++;
        }
        function indModelEnd(batch) {
            batch.meshes.forEach(function (mesh) {
                mesh.visible = mesh.count > 0;
                if (mesh.visible) {
                    mesh.instanceMatrix.needsUpdate = true;
                    mesh.instanceColor.needsUpdate = true;
                }
            });
        }
        function indModelProp(geo, x, y, z) {
            let mesh = new THREE.Mesh(indGeo(geo), indMat(new THREE.MeshLambertMaterial({ vertexColors: true })));
            mesh.position.set(x, y, z);
            return indAdd(mesh);
        }
        function indReleaseProp(mesh) {
            scene.remove(mesh);
            let i = ind.objs.indexOf(mesh);
            if (i >= 0) ind.objs.splice(i, 1);
            let g = ind.geos.indexOf(mesh.geometry);
            if (g >= 0) { ind.geos.splice(g, 1); mesh.geometry.dispose(); }
            let m = ind.mats.indexOf(mesh.material);
            if (m >= 0) {
                ind.mats.splice(m, 1);
                if (mesh.material.map) mesh.material.map.dispose();
                mesh.material.dispose();
            }
        }

        function indDeviceGeo(key) {
            const body = IND_DEVS[key].col, dark = IND_DARK_METAL, steel = IND_EDGE_METAL, brass = IND_BRASS;
            return maModelGeo(function (p) {
                const foot = (w = 0.95, d = 0.88) => p.box(dark, 0, 0.07, 0, w, 0.14, d);
                const face = (y, z, w = 0.31) => {
                    p.box(dark, 0, y, z, w, 0.19, 0.055);
                    p.box(0x9de4cb, -w * 0.17, y, z + 0.035, w * 0.34, 0.068, 0.025);
                    p.box(brass, w * 0.25, y, z + 0.035, 0.049, 0.055, 0.021);
                };
                const tank = (x, y, r, h, col, horizontal = false) => {
                    let ax = horizontal ? Math.PI / 2 : 0;
                    p.tube(col, x, y, 0, r * 0.87, r, h, ax, 0, 12);
                    [-1, 1].forEach(function (s) {
                        let off = s * h * 0.37;
                        p.tube(steel, x, y + (horizontal ? 0 : off), horizontal ? off : 0, r * 1.02, r * 1.02, 0.075, ax);
                    });
                };
                const rotor = (y, z, scale, blades) => {
                    let tall = key === 'wind' || key === 'windmill' || key === 'fan';
                    let size = IND_DEVS[key].size, vertical = tall ? scale * size[0] / size[1] : scale;
                    const bar = (color, ax, ay, bx, by, w, at) => {
                        let dx = bx - ax, dy = by - ay;
                        p.box(color, (ax + bx) / 2, y + (ay + by) / 2, at, w, Math.hypot(dx, dy), 0.075, 0, -Math.atan2(dx, dy));
                    };
                    if (!tall) p.hoop(dark, 0, y, z, scale, scale * 0.085, 0);
                    if (key === 'fan') {
                        for (let i = 0; i < 12; i++) {
                            let a = i * Math.PI / 6, b = a + Math.PI / 6;
                            bar(dark, scale * Math.cos(a), vertical * Math.sin(a), scale * Math.cos(b), vertical * Math.sin(b), 0.055, z);
                        }
                    }
                    p.oval(steel, 0, y, z + 0.025, scale * 0.48, vertical * 0.48, 0.15);
                    for (let i = 0; i < blades; i++) {
                        let a = (i / blades) * Math.PI * 2 + 0.21, x = scale * Math.sin(a), h = vertical * Math.cos(a);
                        bar(body, x * 0.20, h * 0.20, x * 0.93, h * 0.93, vertical * 0.33, z + 0.037);
                    }
                };
                foot();
                if (key === 'bank') {
                    p.box(body, 0, 0.43, 0, 0.88, 0.6, 0.76);
                    for (let i = -1; i <= 1; i++) {
                        p.tube(dark, i * 0.22, 0.71, 0, 0.094, 0.094, 0.45);
                        p.tube(i === 0 ? 0xc66a55 : brass, i * 0.22, 0.96, 0, 0.075, 0.065, 0.08);
                    }
                    face(0.42, 0.398, 0.54);
                } else if (key === 'gen' || key === 'geo') {
                    tank(0, 0.47, 0.32, 0.84, body, true);
                    p.tube(dark, -0.26, 0.77, -0.23, 0.084, 0.098, 0.44);
                    p.tube(key === 'geo' ? 0xe88a4d : brass, -0.26, 0.99, -0.23, 0.10, 0.13, 0.06);
                    p.tube(key === 'geo' ? body : steel, 0.26, 0.80, 0.18, 0.105, 0.105, 0.33);
                    face(0.46, 0.455);
                } else if (key === 'el') {
                    p.box(dark, 0, 0.29, 0, 0.91, 0.30, 0.76);
                    [-1, 1].forEach(function (s) {
                        p.tube(s === 1 ? 0x74d4db : body, s * 0.23, 0.61, -0.08, 0.15, 0.14, 0.47, 0, 0, 8);
                        p.tube(brass, s * 0.23, 0.87, -0.08, 0.11, 0.15, 0.08);
                    });
                    p.box(steel, 0, 0.88, -0.08, 0.48, 0.055, 0.11);
                    face(0.30, 0.40);
                } else if (key === 'lamp' || key === 'anchor') {
                    p.tube(dark, 0, 0.53, 0, 0.075, 0.12, 0.83);
                    if (key === 'lamp') {
                        p.tube(body, 0, 0.89, 0, 0.26, 0.48, 0.24, 0, 0, 10);
                        p.tube(0xfff0ad, 0, 0.75, 0, 0.27, 0.27, 0.08);
                    } else {
                        p.tube(steel, 0, 0.89, 0, 0.27, 0.18, 0.15);
                        p.hoop(0x7fdbc6, 0, 0.89, 0, 0.34, 0.028, Math.PI / 2);
                    }
                } else if (key === 'pump' || key === 'turbine' || key === 'blower' || key === 'fan' || key === 'wind' || key === 'windmill') {
                    if (key === 'wind' || key === 'windmill' || key === 'fan') {
                        p.tube(dark, 0, 0.48, 0, 0.075, 0.13, 0.80);
                        let range = key === 'fan' ? 0.68 : key === 'windmill' ? 0.47 : 1.68;
                        rotor(0.81, 0.08, range, key === 'windmill' ? 4 : 3);
                    } else {
                        p.tube(body, 0, 0.48, 0, 0.36, 0.40, 0.65, Math.PI / 2);
                        if (key === 'pump') {
                            p.tube(steel, 0.20, 0.76, 0, 0.14, 0.15, 0.34);
                            p.tube(brass, -0.34, 0.48, 0, 0.13, 0.15, 0.28, 0, Math.PI / 2);
                            p.tube(dark, 0, 0.48, 0.42, 0.19, 0.19, 0.12, Math.PI / 2);
                        } else rotor(0.48, 0.39, 0.30, key === 'turbine' ? 6 : 4);
                    }
                } else if (key === 'press' || key === 'crusher') {
                    [-1, 1].forEach(function (s) { p.box(steel, s * 0.37, 0.52, 0, 0.18, 0.86, 0.65); });
                    p.box(body, 0, 0.90, 0, 0.9, 0.20, 0.72);
                    if (key === 'press') {
                        p.tube(brass, 0, 0.63, 0, 0.105, 0.12, 0.36);
                        p.box(dark, 0, 0.44, 0, 0.48, 0.115, 0.63);
                    } else {
                        p.tube(dark, 0, 0.70, 0, 0.37, 0.14, 0.3, 0, 0, 4);
                        p.box(brass, 0, 0.36, 0.18, 0.51, 0.13, 0.54);
                    }
                    face(0.89, 0.38, 0.42);
                } else if (key === 'furnace' || key === 'fridge') {
                    p.box(body, 0, 0.53, 0, 0.86, 0.87, 0.81);
                    if (key === 'fridge') {
                        p.box(0xe3edea, 0, 0.46, 0.435, 0.79, 0.57, 0.09);
                        p.box(steel, 0, 0.83, 0.435, 0.79, 0.147, 0.09);
                        p.box(dark, -0.29, 0.63, 0.51, 0.06, 0.21, 0.071);
                        p.box(dark, -0.29, 0.83, 0.51, 0.06, 0.072, 0.071);
                    } else {
                        p.box(dark, 0, 0.46, 0.44, 0.61, 0.46, 0.09);
                        p.box(0xff9f46, 0, 0.48, 0.50, 0.40, 0.18, 0.028);
                        face(0.79, 0.43);
                    }
                } else if (key === 'comp' || key === 'cond' || key === 'centrifuge') {
                    if (key === 'comp') {
                        tank(0, 0.37, 0.269, 0.89, body, true);
                        p.box(steel, -0.12, 0.74, -0.05, 0.42, 0.31, 0.47);
                        rotor(0.74, 0.219, 0.152, 4);
                        p.tube(brass, 0.28, 0.69, 0.08, 0.072, 0.078, 0.28);
                    } else if (key === 'cond') {
                        p.box(body, 0, 0.51, 0, 0.87, 0.8, 0.78);
                        [0.30, 0.49, 0.68].forEach(function (y) { p.box(steel, 0, y, 0.409, 0.70, 0.085, 0.085); });
                        p.tube(brass, -0.28, 0.74, -0.22, 0.079, 0.089, 0.48);
                        face(0.85, 0.42);
                    } else {
                        tank(0, 0.54, 0.39, 0.62, body);
                        p.tube(dark, 0, 0.86, 0, 0.29, 0.38, 0.16);
                        p.tube(0xa9d9dc, 0, 0.955, 0, 0.19, 0.23, 0.073);
                    }
                } else if (key === 'reactor' || key === 'snuke' || key === 'asu' || key === 'frac') {
                    tank(key === 'asu' ? -0.19 : 0, 0.54, key === 'asu' ? 0.24 : 0.34, 0.78, body);
                    if (key === 'asu') tank(0.25, 0.46, 0.19, 0.63, 0x75abb7);
                    else if (key === 'frac') {
                        [0.33, 0.56, 0.78].forEach(function (y) {
                            p.tube(steel, 0.32, y, 0, 0.067, 0.067, 0.32, 0, Math.PI / 2);
                            p.tube(brass, 0.47, y + 0.038, 0, 0.074, 0.09, 0.15);
                        });
                    } else {
                        [-1, 1].forEach(function (s) { p.tube(s === 1 ? brass : 0x77bfa1, s * 0.17, 0.96, -0.06, 0.065, 0.075, 0.15); });
                        p.box(key === 'snuke' ? 0x7da9ba : brass, 0, 0.50, 0.34, 0.31, 0.20, 0.12);
                    }
                    face(0.31, 0.365);
                } else if (key === 'tower' || key === 'oiltank' || key === 'gastank') {
                    if (key === 'tower') {
                        [-1, 1].forEach(function (s) { p.box(dark, s * 0.28, 0.37, 0, 0.109, 0.58, 0.70); });
                        tank(0, 0.74, 0.39, 0.37, body);
                        p.tube(steel, 0, 0.96, 0, 0.16, 0.36, 0.11);
                    } else {
                        tank(0, key === 'oiltank' ? 0.46 : 0.54, 0.34, 0.81, body, key === 'oiltank');
                        p.tube(brass, 0.15, key === 'oiltank' ? 0.81 : 0.94, 0.07, 0.079, 0.10, 0.15);
                        face(0.53, key === 'oiltank' ? 0.42 : 0.33);
                    }
                } else if (key === 'crank' || key === 'xfmr' || key === 'accel') {
                    if (key === 'accel') {
                        p.box(body, 0, 0.24, 0, 0.92, 0.28, 0.79);
                        p.hoop(steel, 0, 0.61, 0, 0.36, 0.072, 0);
                        p.hoop(0x9deedb, 0, 0.61, 0.08, 0.27, 0.027, 0);
                    } else if (key === 'crank') {
                        p.box(body, 0, 0.43, 0, 0.70, 0.59, 0.64);
                        rotor(0.52, 0.36, 0.31, 3);
                        p.box(brass, 0.16, 0.65, 0.446, 0.16, 0.27, 0.12, 0, 0.50);
                    } else {
                        p.box(dark, 0, 0.52, 0, 0.83, 0.61, 0.74);
                        [-1, 1].forEach(function (s) {
                            p.tube(brass, s * 0.21, 0.56, 0, 0.17, 0.17, 0.61);
                            [0.40, 0.56, 0.72].forEach(function (y) { p.hoop(steel, s * 0.21, y, 0, 0.17, 0.025, Math.PI / 2); });
                        });
                    }
                } else if (key === 'solar') {
                    p.box(steel, 0, 0.41, 0, 0.16, 0.59, 0.17);
                    p.box(dark, 0, 0.68, 0, 1.03, 0.092, 0.89, -0.28);
                    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) {
                        p.box(0x396d9f, x * 0.313, 0.74 + z * 0.078, z * 0.255, 0.29, 0.045, 0.233, -0.28);
                    }
                } else if (key === 'pad') {
                    p.box(steel, 0, 0.37, 0, 0.9, 0.47, 0.85);
                    p.hoop(brass, 0, 0.68, 0, 0.31, 0.029, Math.PI / 2);
                    [-1, 1].forEach(function (s) { p.box(dark, s * 0.44, 0.81, -0.33, 0.10, 0.91, 0.12); });
                } else {
                    // 电路元件：按钮、拨杆和灯保留不同的顶面；逻辑门按输入输出脚数和内部排线区分。
                    let circuit = RC_KINDS[key];
                    p.box(body, 0, 0.43, 0, 0.78, 0.50, 0.73);
                    if (key === 'cbtn') p.tube(0xffbb71, 0, 0.78, 0, 0.21, 0.26, 0.21);
                    else if (key === 'clev') p.box(brass, 0, 0.82, 0.0, 0.15, 0.47, 0.13, -0.46);
                    else if (key === 'clamp') p.oval(0xd6ef88, 0, 0.79, 0, 0.53, 0.48, 0.51);
                    else if (key === 'clatch') {
                        p.box(steel, -0.15, 0.73, 0, 0.17, 0.08, 0.44);
                        p.box(steel, 0.15, 0.73, 0, 0.17, 0.08, 0.44);
                        p.box(brass, 0, 0.82, 0.06, 0.38, 0.12, 0.09);
                    }
                    else {
                        let bars = { cand: 2, cor: 3, cnot: 1, cxor: 4, cdelay: 3, cchip: 5 }[key] || 1;
                        for (let i = 0; i < bars; i++) p.box(i % 2 ? brass : steel, (i - (bars - 1) / 2) * 0.105, 0.72, 0, 0.059, 0.095, key === 'cdelay' ? 0.19 + i * 0.09 : 0.53);
                    }
                    if (circuit) [circuit.ins, circuit.outs].forEach(function (n, side) {
                        for (let i = 0; i < n; i++) p.box(brass, (i - (n - 1) / 2) * 0.21, 0.37, side ? 0.42 : -0.42, 0.087, 0.081, 0.17);
                    });
                }
            });
        }

        function indFurnitureGeo(kind, color, metal) {
            let wood = 0x88664c, rim = 0x493d38, light = 0xdac39e;
            return maModelGeo(function (p) {
                if (kind === 'chest') {
                    p.box(color, 0, 0.40, 0, 0.98, 0.72, 0.91);
                    p.box(metal ? IND_EDGE_METAL : light, 0, 0.82, 0, 1.04, 0.20, 0.97);
                    [-1, 1].forEach(function (s) { p.box(metal ? rim : 0x724e37, s * 0.33, 0.44, 0.464, 0.10, 0.76, 0.08); });
                    p.box(IND_BRASS, 0, 0.61, 0.51, 0.22, 0.22, 0.10);
                    p.box(rim, 0, 0.63, 0.57, 0.078, 0.055, 0.019);
                } else if (kind === 'bed' || kind === 'bench') {
                    [-1, 1].forEach(function (x) { [-1, 1].forEach(function (z) {
                        p.box(rim, x * 0.39, kind === 'bed' ? 0.33 : 0.42, z * 0.39, 0.14, kind === 'bed' ? 0.66 : 0.82, 0.15);
                    }); });
                    if (kind === 'bed') {
                        p.box(wood, 0, 0.58, 0, 0.99, 0.38, 0.98);
                        p.box(color, 0, 0.85, 0.15, 0.91, 0.28, 0.61);
                        p.box(0xf8ebd1, 0, 0.90, -0.27, 0.64, 0.22, 0.29);
                        p.box(IND_EDGE_METAL, 0, 0.99, 0.29, 0.92, 0.066, 0.085);
                    } else {
                        p.box(wood, 0, 0.52, -0.31, 0.76, 0.11, 0.09);
                        p.box(color, 0, 0.85, 0, 1.04, 0.21, 0.99);
                        [-1, 1].forEach(function (x) { p.box(light, x * 0.24, 0.965, 0, 0.41, 0.029, 0.96); });
                        p.box(IND_DARK_METAL, 0.32, 1.012, 0.30, 0.23, 0.14, 0.31);
                        p.tube(IND_EDGE_METAL, 0.32, 0.995, 0.50, 0.023, 0.024, 0.24, 0, Math.PI / 2);
                    }
                } else if (kind === 'pool') {
                    p.box(0x4c889b, 0, 0.29, 0, 0.98, 0.58, 0.97);
                    p.box(0x8cd3e5, 0, 0.67, 0, 0.82, 0.15, 0.82);
                    [-1, 1].forEach(function (s) {
                        p.box(0xbabdb0, s * 0.44, 0.80, 0, 0.12, 0.39, 0.99);
                        p.box(0xd5ccba, 0, 0.80, s * 0.44, 0.83, 0.39, 0.12);
                    });
                } else if (kind === 'furnace' || kind === 'kiln') {
                    p.tube(color, 0, 0.46, 0, 0.38, 0.50, 0.91, 0, 0, 8);
                    p.tube(0x5b4842, 0, 0.92, 0, 0.21, 0.36, 0.19, 0, 0, 8);
                    p.box(rim, 0, 0.44, 0.466, 0.53, 0.51, 0.10);
                    p.box(0x21262b, 0, 0.36, 0.52, 0.40, 0.28, 0.038);
                    [0.19, 0.66].forEach(function (y) { p.hoop(light, 0, y, 0, 0.44 - y * 0.06, 0.020, Math.PI / 2); });
                } else {
                    p.box(color, 0, 0.42, 0, 0.97, 0.79, 0.90);
                    p.box(rim, 0, 0.36, 0.46, 0.56, 0.43, 0.065);
                    p.box(0x22242a, 0, 0.38, 0.503, 0.40, 0.27, 0.025);
                    p.box(0x696569, 0, 0.84, 0, 1.04, 0.16, 1.02);
                    [-1, 1].forEach(function (s) {
                        p.hoop(0x252c31, s * 0.23, 0.96, 0, 0.14, 0.03, Math.PI / 2);
                        p.box(light, s * 0.35, 0.175, 0.468, 0.12, 0.07, 0.06);
                    });
                }
            });
        }

        function indVehicleGeo(kind, color) {
            return maModelGeo(function (p) {
                const tire = 0x323b40, rim = IND_EDGE_METAL;
                const wheel = (x, z, radius, width) => {
                    p.tube(tire, x, radius, z, radius, radius, width, 0, Math.PI / 2, 14);
                    p.tube(rim, x, radius, z, radius * 0.57, radius * 0.57, width + 0.045, 0, Math.PI / 2, 10);
                };
                if (kind === 'raft') {
                    for (let i = -2; i <= 2; i++) p.tube(0x946b4d, 0.43 * i, 0.13, 0, 0.22, 0.22, 2.8, Math.PI / 2, 0, 8);
                    [-1, 1].forEach(function (s) { p.box(color, 0, 0.27, s * 0.72, 2.12, 0.13, 0.22); });
                } else if (kind === 'bike') {
                    [-1, 1].forEach(function (s) { wheel(0, s * 0.72, 0.31, 0.12); });
                    p.box(color, 0, 0.56, 0, 0.115, 0.12, 1.38, -0.18);
                    p.box(color, 0, 0.55, -0.32, 0.115, 0.13, 0.85, 0.61);
                    p.tube(rim, 0, 0.66, 0.65, 0.045, 0.06, 0.82, -0.18);
                    p.tube(rim, 0, 1.025, 0.58, 0.046, 0.046, 0.57, 0, Math.PI / 2);
                    p.box(tire, 0, 0.89, -0.30, 0.29, 0.12, 0.31);
                } else {
                    [-1, 1].forEach(function (x) { [-1, 1].forEach(function (z) { wheel(x * 0.73, z * 0.95, 0.36, 0.26); }); });
                    p.box(color, 0, 0.58, 0, 1.6, 0.64, 2.78);
                    p.box(rim, 0, 0.46, 1.415, 1.53, 0.18, 0.14);
                    p.box(0x5d8c9f, 0, 1.0, -0.17, 1.36, 0.48, 1.44);
                    p.box(color, 0, 1.27, -0.17, 1.45, 0.14, 1.50);
                    [-1, 1].forEach(function (s) {
                        p.box(0xffe4a2, s * 0.56, 0.67, 1.41, 0.24, 0.16, 0.09);
                        p.box(0xe86d58, s * 0.58, 0.65, -1.41, 0.19, 0.14, 0.08);
                    });
                }
            });
        }

        function indAnimalGeo(kind) {
            const coat = IND_ANIMALS[kind].col, dark = 0x4a3d38, light = 0xeed5ad;
            return maModelGeo(function (p) {
                let small = kind === 'rabbit' || kind === 'cat';
                let headY = kind === 'deer' ? 0.79 : 0.64;
                p.oval(coat, 0, small ? 0.41 : 0.48, -0.08, 0.96, small ? 0.65 : 0.82, 1.09);
                p.oval(coat, 0, headY, 0.36, 0.66, 0.54, 0.52);
                p.oval(kind === 'cow' || kind === 'dog' ? light : coat, 0, headY - 0.12, 0.58, 0.52, 0.30, 0.36);
                [-1, 1].forEach(function (s) {
                    [-1, 1].forEach(function (z) {
                        p.box(coat, s * 0.29, 0.19, z * 0.31, 0.16, 0.36, 0.21);
                        p.box(dark, s * 0.29, 0.048, z * 0.31 + 0.04, 0.18, 0.09, 0.23);
                    });
                    p.oval(dark, s * 0.18, headY + 0.07, 0.546, 0.074, 0.101, 0.075);
                    if (kind === 'cow' || kind === 'deer') {
                        let h = kind === 'deer' ? 0.36 : 0.20;
                        p.tube(light, s * 0.28, headY + 0.25, 0.28, 0.025, 0.085, h, 0, -s * 0.52, 5);
                        if (kind === 'deer') p.tube(light, s * 0.40, headY + 0.38, 0.28, 0.021, 0.047, 0.2, 0.22, s * 0.52, 5);
                    } else if (kind === 'cat' || kind === 'rabbit') {
                        let h = kind === 'rabbit' ? 0.45 : 0.24;
                        p.tube(coat, s * 0.21, headY + h * 0.57 + 0.12, 0.27, kind === 'rabbit' ? 0.051 : 0.016, 0.142, h, -0.10, -s * 0.28, 5);
                        p.oval(0xdaae9e, s * 0.21, headY + h * 0.56 + 0.12, 0.34, 0.095, h * 0.59, 0.062, -0.10, -s * 0.28);
                    } else {
                        p.oval(kind === 'dog' ? dark : coat, s * 0.31, headY - 0.04, 0.30, 0.26, 0.43, 0.23, 0, -s * 0.42);
                    }
                });
                if (kind === 'sheep') {
                    [-1, 1].forEach(function (s) { p.oval(0xfff4dd, s * 0.26, 0.64, -0.12, 0.66, 0.58, 0.87); });
                    p.oval(0xfff4dd, 0, 0.81, 0.37, 0.61, 0.36, 0.49);
                } else if (kind === 'cow') {
                    p.oval(light, 0.31, 0.51, -0.11, 0.49, 0.48, 0.61);
                    p.oval(light, -0.30, 0.53, -0.27, 0.45, 0.44, 0.42);
                }
                if (kind === 'rabbit') p.oval(0xffedd4, 0, 0.46, -0.56, 0.32, 0.31, 0.31);
                else p.tube(coat, 0, 0.57, -0.55, 0.052, 0.11, kind === 'cat' ? 0.61 : 0.38, -0.46, -0.17);
            });
        }

        function indCropGeo(style) {
            let [kind, stage] = style.split(':'), ripe = stage === 'ripe';
            return maModelGeo(function (p) {
                let leaf = ripe ? 0x499048 : 0x6d9a51, stem = 0x659653;
                if (kind === 'wheat' || kind === 'corn' || kind === 'cane') {
                    [-1, 0, 1].forEach(function (s) {
                        let y = 0.65 + (s === 0 ? 0.24 : 0.06);
                        p.tube(stem, s * 0.16, y / 2, 0, 0.032, 0.045, y, 0, -s * 0.17, 5);
                        p.oval(leaf, s * 0.23 + 0.05, y * 0.50, 0, 0.30, 0.14, 0.14, 0, s * 0.68);
                        if (ripe) {
                            let grain = kind === 'cane' ? 0xc5da85 : 0xf3c96c;
                            p.oval(grain, s * 0.2, y, 0, kind === 'corn' ? 0.24 : 0.15, 0.40, 0.15, 0, -s * 0.17);
                        }
                    });
                } else if (kind === 'tomato' || kind === 'cotton') {
                    p.tube(stem, 0, 0.36, 0, 0.043, 0.055, 0.72, 0, 0, 5);
                    [-1, 0, 1].forEach(function (s) {
                        let y = s === 0 ? 0.69 : 0.43;
                        p.oval(leaf, s * 0.22, y - 0.18, 0.04, 0.41, 0.19, 0.27, 0.12, s * 0.41);
                        if (ripe) p.oval(kind === 'tomato' ? 0xe6674e : 0xfff3d6, s * 0.24, y, 0.09, 0.33, 0.32, 0.31);
                    });
                } else {
                    [-1, 1].forEach(function (s) {
                        p.oval(leaf, s * 0.23, 0.26, 0.02, 0.52, kind === 'radish' ? 0.46 : 0.29, 0.36, 0, s * 0.60);
                        p.oval(stem, 0.03, 0.30, s * 0.20, 0.34, 0.33, 0.43, s * 0.60);
                    });
                    if (ripe) {
                        let fruit = { pumpkin: 0xf0a03b, potato: 0xc3a672, radish: 0xe37e86, cabbage: 0xa4cc77 }[kind] || stem;
                        [-1, 0, 1].forEach(function (s) { p.oval(fruit, s * 0.18, 0.18, 0.13, 0.40, 0.40, 0.46); });
                    }
                }
            });
        }

        function indTreeGeo(kind) {
            let leaf = kind === 'cactus' ? 0x499366 : WD_TREE[kind].col;
            return maModelGeo(function (p) {
                if (kind === 'cactus') {
                    p.tube(leaf, 0, 0.94, 0, 0.26, 0.30, 1.87, 0, 0, 8);
                    [-1, 1].forEach(function (s) {
                        p.tube(0x69a777, s * 0.30, s > 0 ? 1.03 : 0.72, 0, 0.125, 0.155, 0.64, 0, -s * 0.92, 7);
                        p.tube(leaf, s * 0.48, s > 0 ? 1.27 : 0.94, 0, 0.135, 0.13, 0.54);
                    });
                    return;
                }
                let height = WD_TREE[kind].th;
                p.tube(0x876649, 0, height / 2, 0, 0.19, 0.36, height, kind === 'palm' ? 0.10 : 0, 0, 8);
                if (kind === 'pine') {
                    [0, 1, 2].forEach(function (i) {
                        p.tube(i === 2 ? 0x47784c : leaf, 0, 2.18 + i * 0.9, 0, 0.055, 1.37 - i * 0.31, 1.92, 0, 0, 8);
                    });
                } else if (kind === 'palm') {
                    for (let i = 0; i < 6; i++) {
                        let a = i * Math.PI / 3, x = Math.sin(a), z = Math.cos(a);
                        p.oval(i % 2 ? 0x8db960 : leaf, x * 1.03, height - 0.38, z * 1.03, Math.abs(x) * 1.83 + 0.55, 0.43, Math.abs(z) * 1.83 + 0.55, x * 0.12, -z * 0.10);
                    }
                    p.oval(0x856640, 0.12, height - 0.45, 0.25, 0.52, 0.59, 0.59);
                } else {
                    [-1, 1].forEach(function (s) {
                        p.tube(0x795e47, s * 0.38, height - 0.17, 0, 0.13, 0.20, 1.35, 0, -s * 0.55);
                        p.oval(leaf, s * 0.96, height + 0.53, s * 0.38, 2.15, 2.07, 2.09);
                    });
                    p.oval(kind === 'rubber' ? 0x88b874 : 0x73a45f, 0, height + 1.21, 0.03, 2.39, 2.23, 2.28);
                    if (kind === 'rubber') p.box(0xefd9ab, 0, 1.17, 0.223, 0.21, 0.13, 0.08, 0, 0.35);
                }
            });
        }

        function indOutcropGeo() {
            return maModelGeo(function (p) {
                p.oval(0x89908f, 0, -0.13, 0, 1.42, 0.77, 1.25);
                p.oval(0xd4cfc0, -0.32, 0.11, -0.17, 0.80, 0.73, 0.83, 0, 0.31);
                p.oval(0xf0e5cb, 0.41, 0.19, 0.17, 0.69, 0.81, 0.66, 0, -0.33);
            });
        }

        function indPlotGeo() {
            return maModelGeo(function (p) {
                p.box(0xa99b8a, 0, 0.023, 0, 1.88, 0.047, 1.88);
                [-0.62, -0.21, 0.21, 0.62].forEach(function (x) {
                    p.box(0xe1ccaf, x, 0.051, 0, 0.27, 0.054, 1.76);
                });
            });
        }

        function indWallMap(type) {
            let cv = document.createElement('canvas'); cv.width = cv.height = 128;
            let g = cv.getContext('2d'), wood = type === 'hut' || type === 'shack';
            g.fillStyle = '#c1baac'; g.fillRect(0, 0, 128, 128);
            for (let y = 0; y < 128; y += 16) {
                for (let x = wood ? 0 : -16 * ((y / 16) % 2); x < 128; x += wood ? 128 : 32) {
                    let shade = 214 + (icHash(type + x + '/' + y) % 35);
                    g.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')';
                    g.fillRect(x + 1, y + 1, wood ? 128 : 30, 14);
                    g.fillStyle = '#f4eadd'; g.fillRect(x + 2, y + 1, wood ? 126 : 28, 1);
                }
            }
            let t = new THREE.CanvasTexture(cv);
            t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
            return t;
        }

        function indUpdatePickupLabel(aim) {
            let label = ind.pickupLabel;
            if (!aim || aim.kind !== 'item' || ind.panel) {
                if (label) label.visible = false;
                return;
            }
            if (!label) {
                let cv = document.createElement('canvas');
                cv.width = 512; cv.height = 84;
                let mat = indMat(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthWrite: false }));
                label = ind.pickupLabel = indAdd(new THREE.Sprite(mat));
                label.scale.set(2.12, 0.35, 1);
            }
            let item = aim.o, text = indName(item.k) + ' ×' + item.n;
            if (label.userData.text !== text) {
                let cv = label.material.map.image, g = cv.getContext('2d');
                g.clearRect(0, 0, cv.width, cv.height);
                g.fillStyle = '#213333'; g.fillRect(0, 5, cv.width, cv.height - 10);
                g.fillStyle = '#fff4da'; g.font = 'bold 42px sans-serif';
                g.textAlign = 'center'; g.textBaseline = 'middle';
                g.fillText(text, cv.width / 2, cv.height / 2 + 2, cv.width - 30);
                label.material.map.needsUpdate = true;
                label.userData.text = text;
            }
            label.visible = true;
            label.position.set(item.x, indGround(item.x, item.z) + 1.03, item.z);
        }
