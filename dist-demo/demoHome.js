(function() {
	// config/env.ts
	/** 进程环境变量（脚本与测试环境）。 */
	function readProcessEnv() {
		const env = globalThis.process?.env ?? {};
		return {
			USE_MOCK: env.USE_MOCK,
			VITE_USE_MOCK: env.VITE_USE_MOCK,
			MOCK_DELAY_MIN_MS: env.MOCK_DELAY_MIN_MS,
			MOCK_DELAY_MAX_MS: env.MOCK_DELAY_MAX_MS
		};
	}
	/** 构建期环境变量（Vite 注入；Node 下没有这个对象，按未设置处理）。 */
	function readBuildEnv() {
		const env = {
			"BASE_URL": "/",
			"DEV": false,
			"MODE": "production",
			"PROD": true,
			"SSR": false
		};
		if (!env) return {};
		return {
			USE_MOCK: env.USE_MOCK,
			VITE_USE_MOCK: env.VITE_USE_MOCK,
			MOCK_DELAY_MIN_MS: env.MOCK_DELAY_MIN_MS,
			MOCK_DELAY_MAX_MS: env.MOCK_DELAY_MAX_MS
		};
	}
	/** 合并两份快照，构建期优先于进程环境。 */
	function mergedEnv() {
		const proc = readProcessEnv();
		const build = readBuildEnv();
		return {
			USE_MOCK: build.USE_MOCK ?? proc.USE_MOCK,
			VITE_USE_MOCK: build.VITE_USE_MOCK ?? proc.VITE_USE_MOCK,
			MOCK_DELAY_MIN_MS: build.MOCK_DELAY_MIN_MS ?? proc.MOCK_DELAY_MIN_MS,
			MOCK_DELAY_MAX_MS: build.MOCK_DELAY_MAX_MS ?? proc.MOCK_DELAY_MAX_MS
		};
	}
	/** 把开关字面量解析成布尔值，未设置时返回 false。 */
	function resolveUseMock(env = mergedEnv()) {
		const raw = (env.USE_MOCK ?? env.VITE_USE_MOCK)?.trim().toLowerCase();
		if (!raw) return false;
		return raw === "true" || raw === "1" || raw === "yes" || raw === "on";
	}
	resolveUseMock();
	// mock/auth.ts
	/** 虚构企业名白名单。 */
	var FICTIONAL_COMPANY_NAMES = [
		"示例科技有限公司",
		"样例智能制造有限公司",
		"示例供应链管理有限公司",
		"样例新材料有限公司"
	];
	var LOGIN_NORMAL = {
		token: "mock-access-token-0000",
		expires_in: 7200,
		member: {
			id: "mem-mock-0001",
			nickname: "演示会员",
			phone_masked: "138****0000"
		}
	};
	var LOGIN_FORBIDDEN = {
		code: "AUTH_FORBIDDEN",
		message: "当前账号未开通会员空间权限"
	};
	var LOGIN_INVALID = {
		code: "AUTH_INVALID_CODE",
		message: "登录凭证已失效，请重新授权"
	};
	var PHONE_CHECK_NORMAL = {
		matched: true,
		member_id: "mem-mock-0001",
		member_name: FICTIONAL_COMPANY_NAMES[0]
	};
	/** auth 领域的 mock 路由表。 */
	var AUTH_MOCK_ROUTES = [{
		method: "POST",
		path: "/api/mini/auth/login",
		cases: {
			normal: {
				status: 200,
				data: LOGIN_NORMAL
			},
			forbidden: {
				status: 403,
				error: LOGIN_FORBIDDEN
			},
			invalid: {
				status: 422,
				error: LOGIN_INVALID
			}
		}
	}, {
		method: "POST",
		path: "/api/mini/auth/phone-check",
		cases: {
			normal: {
				status: 200,
				data: PHONE_CHECK_NORMAL
			},
			empty: {
				status: 200,
				data: {
					matched: false,
					member_id: null,
					member_name: null
				}
			},
			invalid: {
				status: 422,
				error: {
					code: "AUTH_DIGEST_INVALID",
					message: "手机号摘要格式不正确"
				}
			}
		}
	}];
	/** home 领域的 mock 路由表。 */
	var HOME_MOCK_ROUTES = [{
		method: "GET",
		path: "/api/mini/home",
		cases: {
			normal: {
				status: 200,
				data: {
					banners: [{
						id: "ban-mock-0001",
						title: "会员空间产业资源季",
						subtitle: "示例科技与样例智能制造达成场景合作",
						image_path: "/assets/banner-mock-0001.svg",
						theme_color: "#1f6feb",
						link_type: "resource",
						link_value: "res-mock-0001",
						order: 1
					}, {
						id: "ban-mock-0002",
						title: "资源对接工作台上线",
						subtitle: "会员可在小程序直接提交资源需求",
						image_path: "/assets/banner-mock-0002.svg",
						theme_color: "#2da44e",
						link_type: "notice",
						link_value: "not-mock-0001",
						order: 2
					}],
					entries: [
						{
							id: "ent-mock-0001",
							title: "资源对接",
							icon_text: "资",
							route: "/pages/dev/mock-resources",
							order: 1
						},
						{
							id: "ent-mock-0002",
							title: "知识库",
							icon_text: "知",
							route: "/pages/dev/mock-knowledge",
							order: 2
						},
						{
							id: "ent-mock-0003",
							title: "商机流转",
							icon_text: "商",
							route: "/pages/dev/mock-opportunity",
							order: 3
						},
						{
							id: "ent-mock-0004",
							title: "会员服务台",
							icon_text: "服",
							route: "/pages/dev/mock-service",
							order: 4
						}
					],
					recommends: [
						{
							id: "rec-mock-0001",
							resource_id: "res-mock-0001",
							name: FICTIONAL_COMPANY_NAMES[0],
							short_name: "示例科技",
							industry: "智能制造",
							summary: "提供精密结构件打样与批量交付"
						},
						{
							id: "rec-mock-0002",
							resource_id: "res-mock-0002",
							name: FICTIONAL_COMPANY_NAMES[1],
							short_name: "样例智造",
							industry: "工业自动化",
							summary: "产线改造与设备维护服务"
						},
						{
							id: "rec-mock-0003",
							resource_id: "res-mock-0003",
							name: FICTIONAL_COMPANY_NAMES[2],
							short_name: "样例供应链",
							industry: "供应链服务",
							summary: "仓配一体化与跨境物流方案"
						}
					],
					notices: [{
						id: "not-mock-0001",
						title: "会员空间平台第一期试运行公告",
						published_at: "2026-12-01T09:00:00+08:00"
					}, {
						id: "not-mock-0002",
						title: "资源对接流程与资料清单更新",
						published_at: "2026-12-02T09:00:00+08:00"
					}],
					generated_at: "2026-12-02T10:00:00+08:00"
				}
			},
			empty: {
				status: 200,
				data: {
					banners: [],
					entries: [],
					recommends: [],
					notices: [],
					generated_at: "2026-12-02T10:00:00+08:00"
				}
			},
			forbidden: {
				status: 403,
				error: {
					code: "HOME_FORBIDDEN",
					message: "当前账号未开通首页访问权限"
				}
			}
		}
	}];
	// mock/resource.ts
	var RESOURCE_LIST_NORMAL = {
		items: [
			{
				id: "res-mock-0001",
				name: FICTIONAL_COMPANY_NAMES[0],
				short_name: "示例科技",
				industry_tags: ["智能制造", "精密结构件"],
				street_name: "示例路 1 号",
				resource_count: 12,
				verified: true
			},
			{
				id: "res-mock-0002",
				name: FICTIONAL_COMPANY_NAMES[1],
				short_name: "样例智造",
				industry_tags: ["工业自动化", "设备维护"],
				street_name: "样例大道 8 号",
				resource_count: 7,
				verified: true
			},
			{
				id: "res-mock-0003",
				name: FICTIONAL_COMPANY_NAMES[2],
				short_name: "样例供应链",
				industry_tags: ["供应链服务", "仓配一体化"],
				street_name: "示例街 22 号",
				resource_count: 3,
				verified: false
			},
			{
				id: "res-mock-0004",
				name: FICTIONAL_COMPANY_NAMES[3],
				short_name: "样例新材",
				industry_tags: ["新材料"],
				street_name: "样例街 30 号",
				resource_count: 0,
				verified: false
			}
		],
		total: 4,
		has_more: false
	};
	/** 空列表分支：items 为空数组，total 为 0。 */
	var RESOURCE_LIST_EMPTY = {
		items: [],
		total: 0,
		has_more: false
	};
	var RESOURCE_LIST_FORBIDDEN = {
		code: "RESOURCE_FORBIDDEN",
		message: "当前账号无权查看资源列表"
	};
	var RESOURCE_LIST_INVALID = {
		code: "RESOURCE_QUERY_INVALID",
		message: "分页参数非法：page 必须大于 0"
	};
	var RESOURCE_DETAIL_NORMAL = {
		id: "res-mock-0001",
		name: FICTIONAL_COMPANY_NAMES[0],
		short_name: "示例科技",
		industry_tags: ["智能制造", "精密结构件"],
		street_name: "示例路 1 号",
		resource_count: 12,
		verified: true,
		description: "提供精密结构件打样与批量交付，支持会员按批次预约产能。",
		service_channel: "membership_desk",
		opened_at: "2025-11-20T10:00:00+08:00"
	};
	/** resource 领域的 mock 路由表。 */
	var RESOURCE_MOCK_ROUTES = [{
		method: "GET",
		path: "/api/mini/resources",
		cases: {
			normal: {
				status: 200,
				data: RESOURCE_LIST_NORMAL
			},
			empty: {
				status: 200,
				data: RESOURCE_LIST_EMPTY
			},
			forbidden: {
				status: 403,
				error: RESOURCE_LIST_FORBIDDEN
			},
			invalid: {
				status: 422,
				error: RESOURCE_LIST_INVALID
			}
		}
	}, {
		method: "GET",
		path: "/api/mini/resources/{id}",
		cases: {
			normal: {
				status: 200,
				data: RESOURCE_DETAIL_NORMAL
			},
			empty: {
				status: 404,
				error: {
					code: "RESOURCE_NOT_FOUND",
					message: "资源不存在或已下架"
				}
			},
			forbidden: {
				status: 403,
				error: RESOURCE_LIST_FORBIDDEN
			}
		}
	}];
	// mock/index.ts
	/** 全部 mock 路由。 */
	var MOCK_TABLE = [
		...AUTH_MOCK_ROUTES,
		...HOME_MOCK_ROUTES,
		...RESOURCE_MOCK_ROUTES
	];
	// lib/matchPath.ts
	/** 模板里的参数记号。 */
	var PARAM_PATTERN = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g;
	/** 转义正则元字符。 */
	function escapeRegExp(text) {
		return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	}
	var CACHE = /* @__PURE__ */ new Map();
	/** 把路径模板编译成正则与参数名列表。 */
	function compilePath(template) {
		const cached = CACHE.get(template);
		if (cached) return cached;
		const keys = [];
		let source = "^";
		let cursor = 0;
		PARAM_PATTERN.lastIndex = 0;
		let m = PARAM_PATTERN.exec(template);
		while (m !== null) {
			source += escapeRegExp(template.slice(cursor, m.index));
			keys.push(m[1]);
			source += "([^/]+)";
			cursor = m.index + m[0].length;
			m = PARAM_PATTERN.exec(template);
		}
		source += escapeRegExp(template.slice(cursor));
		source += "$";
		const compiled = {
			template,
			source,
			regex: new RegExp(source),
			keys
		};
		CACHE.set(template, compiled);
		return compiled;
	}
	/** 解码一次；非法百分号转义时保留原值。 */
	function decodeOnce(value) {
		try {
			return decodeURIComponent(value);
		} catch {
			return value;
		}
	}
	/** 去掉查询串与片段，只留路径部分。 */
	function stripQuery(path) {
		const q = path.indexOf("?");
		const h = path.indexOf("#");
		const cut = q === -1 ? h : h === -1 ? q : Math.min(q, h);
		return cut === -1 ? path : path.slice(0, cut);
	}
	/**
	* 用模板匹配路径。命中返回参数表（值已解码一次），不命中返回 null。
	*/
	function matchPath(template, path) {
		const compiled = compilePath(template);
		const hit = compiled.regex.exec(stripQuery(path));
		if (!hit) return null;
		const params = {};
		compiled.keys.forEach((key, index) => {
			params[key] = decodeOnce(hit[index + 1] ?? "");
		});
		return params;
	}
	// lib/mockDispatch.ts
	/**
	* mock 分发：把「方法 + 路径」匹配到 mock 表条目并构造响应。
	*
	* 匹配规则：先精确路径，后路径模板；同一方法下模板按登记顺序命中。
	* 延迟可注入：测试环境把 delay 固定为 0，开发环境在配置区间内随机取值。
	*/
	/** 未命中时的空结果。 */
	function miss(template, params) {
		return {
			matched: false,
			status: 0,
			template,
			params,
			delay_ms: 0
		};
	}
	/**
	* 在表里找匹配的路由：先找与去查询串后的路径完全相等的 path，再找带模板变量的路由。
	*/
	function findRoute(method, path, table = MOCK_TABLE) {
		const bare = stripQuery(path);
		const candidates = table.filter((route) => route.method === method);
		for (const route of candidates) if (route.path === bare) return {
			route,
			params: {}
		};
		for (const route of candidates) {
			if (!route.path.includes("{")) continue;
			const params = matchPath(route.path, bare);
			if (params) return {
				route,
				params
			};
		}
		return null;
	}
	/**
	* 分发一次请求。
	*
	* @param method 请求方法
	* @param path 请求路径（可带查询串）
	* @param options.branch 选用哪个分支，默认 normal
	* @param options.delay 延迟来源，默认在区间内随机
	* @param options.table 路由表，默认 MOCK_TABLE
	*/
	function dispatchMock(method, path, options = {}) {
		const found = findRoute(method, path, options.table ?? MOCK_TABLE);
		if (!found) return miss(null, {});
		const { route, params } = found;
		const branch = options.branch ?? "normal";
		const chosen = route.cases[branch] ?? route.cases.normal;
		if (!chosen) return miss(route.path, params);
		const min = options.minDelayMs ?? 200;
		const max = options.maxDelayMs ?? 600;
		const delay = options.delay ? options.delay() : chosen.delay_ms ?? min + Math.floor(Math.random() * (max - min + 1));
		return {
			matched: true,
			status: chosen.status,
			data: chosen.data,
			error: chosen.error,
			template: route.path,
			params,
			delay_ms: delay
		};
	}
	// lib/request.ts
	/**
	* 默认真实适配器：接入后端时替换实现。
	*
	* 本单不联调真实后端，因此这里不发起任何网络请求，只返回明确的错误码，
	* 避免在无后端环境下把错误伪装成空数据。
	*/
	var networkAdapter = async (method, path) => {
		return {
			status: 0,
			data: null,
			error: {
				code: "NETWORK_ADAPTER_NOT_IMPLEMENTED",
				message: "真实请求适配器尚未接入：" + method + " " + path + "；本地开发请开启 USE_MOCK"
			},
			source: "network",
			template: null,
			params: {},
			delay_ms: 0
		};
	};
	/** 默认依赖：延迟区间与 config/env.ts 一致。 */
	function defaultDeps(overrides = {}) {
		return {
			useMock: resolveUseMock(),
			adapter: networkAdapter,
			sleep: (ms) => new Promise((resolve) => {
				setTimeout(resolve, ms);
			}),
			...overrides
		};
	}
	/** 发出一次请求：mock 命中时返回 mock 数据，否则交给真实适配器。 */
	async function request(method, path, body, options = {}) {
		const deps = defaultDeps(options.deps);
		if (!deps.useMock) return deps.adapter(method, path, body);
		const hit = dispatchMock(method, path, {
			branch: options.branch,
			table: deps.table
		});
		if (!hit.matched) return {
			status: 0,
			data: null,
			error: {
				code: "MOCK_ROUTE_NOT_FOUND",
				message: "mock 表未登记该路由：" + method + " " + path
			},
			source: "mock",
			template: null,
			params: {},
			delay_ms: 0
		};
		if (hit.delay_ms > 0) await deps.sleep(hit.delay_ms);
		return {
			status: hit.status,
			data: hit.data ?? null,
			error: hit.error ?? null,
			source: "mock",
			template: hit.template,
			params: hit.params,
			delay_ms: hit.delay_ms
		};
	}
	// pages/dev/render.ts
	/**
	* 演示页共用的极简渲染工具。
	*
	* 本单不引入 UI 框架：小程序端的页面由各页面工单实现，
	* 这里只用原生 DOM 拼出可截图的结构，文本全部来自 mock 数据。
	*/
	/** 创建带类名的元素。 */
	function el(tag, className, text) {
		const node = document.createElement(tag);
		if (className) node.className = className;
		if (text !== void 0) node.textContent = text;
		return node;
	}
	// pages/dev/mockHome.ts
	/** 渲染首页。 */
	async function renderMockHome(container) {
		const result = await request("GET", "/api/mini/home", void 0, { deps: {
			useMock: true,
			sleep: async () => {}
		} });
		container.replaceChildren();
		container.className = "page page-home";
		const head = el("div", "page-head");
		head.appendChild(el("h1", "page-title", "会员空间 · 首页"));
		head.appendChild(el("p", "page-meta", "数据来源：" + result.source + "｜HTTP " + result.status));
		container.appendChild(head);
		const data = result.data;
		if (!data) {
			const err = el("p", "page-error", result.error?.message ?? "加载失败");
			err.setAttribute("data-mock-node", "error");
			container.appendChild(err);
			return {
				nodes: 1,
				source: result.source,
				status: result.status
			};
		}
		const bannerBox = el("section", "banners");
		for (const banner of data.banners) {
			const item = el("article", "banner");
			item.setAttribute("data-mock-node", "banner");
			item.style.setProperty("--theme-color", banner.theme_color);
			item.appendChild(el("h2", "banner-title", banner.title));
			item.appendChild(el("p", "banner-subtitle", banner.subtitle));
			bannerBox.appendChild(item);
		}
		container.appendChild(bannerBox);
		const entryBox = el("section", "entries");
		for (const entry of data.entries) {
			const item = el("div", "entry");
			item.setAttribute("data-mock-node", "entry");
			item.appendChild(el("span", "entry-icon", entry.icon_text));
			item.appendChild(el("span", "entry-title", entry.title));
			entryBox.appendChild(item);
		}
		container.appendChild(entryBox);
		const recBox = el("section", "recommends");
		for (const rec of data.recommends) {
			const item = el("article", "recommend");
			item.setAttribute("data-mock-node", "recommend");
			item.appendChild(el("h3", "recommend-name", rec.name));
			item.appendChild(el("p", "recommend-industry", rec.industry));
			item.appendChild(el("p", "recommend-summary", rec.summary));
			recBox.appendChild(item);
		}
		container.appendChild(recBox);
		const noticeBox = el("section", "notices");
		for (const notice of data.notices) {
			const item = el("li", "notice");
			item.setAttribute("data-mock-node", "notice");
			item.appendChild(el("span", "notice-title", notice.title));
			item.appendChild(el("span", "notice-time", notice.published_at));
			noticeBox.appendChild(item);
		}
		container.appendChild(noticeBox);
		return {
			nodes: container.querySelectorAll("[data-mock-node]").length,
			source: result.source,
			status: result.status
		};
	}
	// pages/dev/netGuard.ts
	/** 挂上网络守卫。 */
	function installNetGuard(target = window) {
		const state = {
			calls: 0,
			restore: () => {}
		};
		const originalFetch = target.fetch;
		target.fetch = function guardedFetch(...args) {
			state.calls += 1;
			return Promise.reject(/* @__PURE__ */ new Error("演示环境已禁用网络请求"));
		};
		const proto = target.XMLHttpRequest?.prototype;
		const originalOpen = proto ? proto.open : void 0;
		const openFn = typeof originalOpen === "function" ? originalOpen : void 0;
		if (proto && openFn) proto.open = function patchedOpen(...args) {
			state.calls += 1;
			throw new Error("演示环境已禁用网络请求");
		};
		state.restore = () => {
			target.fetch = originalFetch;
			if (proto && openFn) proto.open = originalOpen;
		};
		return state;
	}
	// demo/metrics.ts
	/** 把指标条插到容器底部。 */
	function mountMetrics(root, metrics) {
		const bar = document.createElement("div");
		bar.className = "metrics-bar";
		bar.setAttribute("data-metrics", "ac1");
		const keys = [
			["页面", metrics.title],
			["接口", metrics.route],
			["数据来源", metrics.source],
			["HTTP 状态", String(metrics.status)],
			["数据节点", String(metrics.nodes)],
			["网络请求次数", String(metrics.networkCalls)]
		];
		for (const [label, value] of keys) {
			const cell = document.createElement("span");
			cell.className = "metrics-cell";
			cell.setAttribute("data-label", label);
			const name = document.createElement("span");
			name.className = "metrics-label";
			name.textContent = label + "：";
			const val = document.createElement("span");
			val.className = "metrics-value";
			val.textContent = value;
			cell.appendChild(name);
			cell.appendChild(val);
			bar.appendChild(cell);
		}
		root.appendChild(bar);
	}
	// demo/entry-home.ts
	var guard = installNetGuard();
	var root = document.getElementById("app");
	if (!root) throw new Error("缺少 #app 容器");
	var slot = document.createElement("section");
	root.appendChild(slot);
	renderMockHome(slot).then((result) => {
		mountMetrics(root, {
			title: "首页",
			source: result.source,
			status: result.status,
			nodes: result.nodes,
			networkCalls: guard.calls,
			route: "/api/mini/home"
		});
	});
})();
