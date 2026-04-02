import { defineConfig } from "vite";
import uni from "@dcloudio/vite-plugin-uni";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function wxPolyfillPlugin() {
  let outputDir = "";
  return {
    name: "wx-polyfill",
    configResolved(config: any) {
      outputDir = config.build?.outDir || "dist/dev/mp-weixin";
    },
    writeBundle() {
      const vendorPath = path.resolve(outputDir, "common/vendor.js");
      if (!fs.existsSync(vendorPath)) return;
      let content = fs.readFileSync(vendorPath, "utf-8");
      if (content.includes("__WxURL")) return;

      const polyfill = [
        "/* wx-url-polyfill */",
        "var __WxUSP = function(init) {",
        "  this._p = [];",
        "  if (typeof init === 'string') {",
        "    var s = init.charAt(0) === '?' ? init.slice(1) : init;",
        "    if (s) {",
        "      var parts = s.split('&');",
        "      for (var i = 0; i < parts.length; i++) {",
        "        var eq = parts[i].indexOf('=');",
        "        if (eq === -1) this._p.push([decodeURIComponent(parts[i]), '']);",
        "        else this._p.push([decodeURIComponent(parts[i].slice(0, eq)), decodeURIComponent(parts[i].slice(eq + 1))]);",
        "      }",
        "    }",
        "  } else if (init && typeof init === 'object') {",
        "    var keys = Object.keys(init);",
        "    for (var j = 0; j < keys.length; j++) this._p.push([keys[j], String(init[keys[j]])]);",
        "  }",
        "};",
        "__WxUSP.prototype.get = function(k) {",
        "  for (var i = 0; i < this._p.length; i++) if (this._p[i][0] === k) return this._p[i][1];",
        "  return null;",
        "};",
        "__WxUSP.prototype.set = function(k, v) {",
        "  for (var i = 0; i < this._p.length; i++) {",
        "    if (this._p[i][0] === k) { this._p[i][1] = String(v); return; }",
        "  }",
        "  this._p.push([k, String(v)]);",
        "};",
        "__WxUSP.prototype.append = function(k, v) { this._p.push([k, String(v)]); };",
        "__WxUSP.prototype.has = function(k) {",
        "  for (var i = 0; i < this._p.length; i++) if (this._p[i][0] === k) return true;",
        "  return false;",
        "};",
        "__WxUSP.prototype.toString = function() {",
        "  var o = [];",
        "  for (var i = 0; i < this._p.length; i++)",
        "    o.push(encodeURIComponent(this._p[i][0]) + '=' + encodeURIComponent(this._p[i][1]));",
        "  return o.join('&');",
        "};",
        "__WxUSP.prototype.forEach = function(cb) {",
        "  for (var i = 0; i < this._p.length; i++) cb(this._p[i][1], this._p[i][0]);",
        "};",
        "__WxUSP.prototype.keys = function() {",
        "  var r = []; for (var i = 0; i < this._p.length; i++) r.push(this._p[i][0]); return r;",
        "};",
        "__WxUSP.prototype.values = function() {",
        "  var r = []; for (var i = 0; i < this._p.length; i++) r.push(this._p[i][1]); return r;",
        "};",
        "__WxUSP.prototype.entries = function() { return this._p.slice(); };",
        "",
        "var __WxURL = function(url, base) {",
        "  var str = String(url);",
        "  if (base !== void 0 && !/^https?:\\/\\//i.test(str)) {",
        "    var b = (typeof base === 'object' && base !== null && base.href) ? String(base.href) : String(base);",
        "    if (str.charAt(0) === '/') {",
        "      var origin = b.match(/^(https?:\\/\\/[^\\/?#]*)/);",
        "      if (origin) str = origin[1] + str;",
        "    } else {",
        "      str = b.replace(/[?#].*$/, '').replace(/\\/[^\\/]*$/, '/') + str;",
        "    }",
        "  }",
        "  var m = str.match(/^(https?:)\\/\\/([^\\/:?#]*)(?::(\\d+))?(\\/[^?#]*)?(\\?[^#]*)?(#.*)?$/);",
        "  if (!m) throw new TypeError('Invalid URL: ' + url);",
        "  this.protocol = m[1];",
        "  this.hostname = m[2];",
        "  this.port = m[3] || '';",
        "  this.pathname = m[4] || '/';",
        "  this.search = m[5] || '';",
        "  this.hash = m[6] || '';",
        "  this.host = this.port ? this.hostname + ':' + this.port : this.hostname;",
        "  this.origin = this.protocol + '//' + this.host;",
        "  this.href = this.origin + this.pathname + this.search + this.hash;",
        "  this.searchParams = new __WxUSP(this.search);",
        "};",
        "__WxURL.prototype.toString = function() { return this.href; };",
        "",
        "var URL = __WxURL;",
        "var URLSearchParams = __WxUSP;",
        "",
        "/* wx-headers-polyfill */",
        "var __WxHeaders = function(init) {",
        "  this._h = {};",
        "  if (init) {",
        "    if (init instanceof __WxHeaders) {",
        "      var src = init._h;",
        "      var srcKeys = Object.keys(src);",
        "      for (var i = 0; i < srcKeys.length; i++) this._h[srcKeys[i]] = src[srcKeys[i]];",
        "    } else if (Array.isArray(init)) {",
        "      for (var i = 0; i < init.length; i++) this._h[init[i][0].toLowerCase()] = String(init[i][1]);",
        "    } else if (typeof init === 'object') {",
        "      var keys = Object.keys(init);",
        "      for (var i = 0; i < keys.length; i++) this._h[keys[i].toLowerCase()] = String(init[keys[i]]);",
        "    }",
        "  }",
        "};",
        "__WxHeaders.prototype.get = function(name) {",
        "  var val = this._h[name.toLowerCase()];",
        "  return val !== undefined ? val : null;",
        "};",
        "__WxHeaders.prototype.set = function(name, value) {",
        "  this._h[name.toLowerCase()] = String(value);",
        "};",
        "__WxHeaders.prototype.has = function(name) {",
        "  return this._h.hasOwnProperty(name.toLowerCase());",
        "};",
        "__WxHeaders.prototype.append = function(name, value) {",
        "  var key = name.toLowerCase();",
        "  if (this._h.hasOwnProperty(key)) this._h[key] = this._h[key] + ', ' + String(value);",
        "  else this._h[key] = String(value);",
        "};",
        "__WxHeaders.prototype.forEach = function(cb) {",
        "  var keys = Object.keys(this._h);",
        "  for (var i = 0; i < keys.length; i++) cb(this._h[keys[i]], keys[i], this);",
        "};",
        "__WxHeaders.prototype.keys = function() { return Object.keys(this._h); };",
        "__WxHeaders.prototype.values = function() {",
        "  var keys = Object.keys(this._h); var r = [];",
        "  for (var i = 0; i < keys.length; i++) r.push(this._h[keys[i]]); return r;",
        "};",
        "__WxHeaders.prototype.entries = function() {",
        "  var keys = Object.keys(this._h); var r = [];",
        "  for (var i = 0; i < keys.length; i++) r.push([keys[i], this._h[keys[i]]]); return r;",
        "};",
        "var Headers = __WxHeaders;",
        "",
        "/* wx-fetch-polyfill */",
        "var __WxResponse = function(body, options) {",
        "  this._body = body;",
        "  this.status = options.status || 200;",
        "  this.statusText = options.statusText || '';",
        "  this.ok = this.status >= 200 && this.status < 300;",
        "  this.headers = new __WxHeaders(options.headers || {});",
        "  this.url = options.url || '';",
        "};",
        "__WxResponse.prototype.json = function() {",
        "  var self = this;",
        "  return Promise.resolve().then(function() {",
        "    if (typeof self._body === 'string') return JSON.parse(self._body);",
        "    return self._body;",
        "  });",
        "};",
        "__WxResponse.prototype.text = function() {",
        "  var self = this;",
        "  return Promise.resolve().then(function() {",
        "    if (typeof self._body === 'string') return self._body;",
        "    return JSON.stringify(self._body);",
        "  });",
        "};",
        "__WxResponse.prototype.blob = function() { return this.text(); };",
        "__WxResponse.prototype.arrayBuffer = function() { return this.text(); };",
        "__WxResponse.prototype.clone = function() {",
        "  return new __WxResponse(this._body, { status: this.status, statusText: this.statusText, headers: this.headers, url: this.url });",
        "};",
        "",
        "var fetch = function(url, options) {",
        "  options = options || {};",
        "  var urlStr = typeof url === 'object' ? url.href || url.toString() : String(url);",
        "  var method = (options.method || 'GET').toUpperCase();",
        "  var reqHeaders = {};",
        "  if (options.headers) {",
        "    if (options.headers instanceof __WxHeaders) {",
        "      options.headers.forEach(function(v, k) { reqHeaders[k] = v; });",
        "    } else if (typeof options.headers === 'object') {",
        "      var hKeys = Object.keys(options.headers);",
        "      for (var i = 0; i < hKeys.length; i++) reqHeaders[hKeys[i]] = options.headers[hKeys[i]];",
        "    }",
        "  }",
        "  var body = options.body;",
        "  if (typeof body === 'string') {",
        "    try { body = JSON.parse(body); } catch(e) {}",
        "  }",
        "  return new Promise(function(resolve, reject) {",
        "    wx.request({",
        "      url: urlStr,",
        "      method: method,",
        "      header: reqHeaders,",
        "      data: body,",
        "      dataType: 'text',",
        "      responseType: 'text',",
        "      success: function(res) {",
        "        var respHeaders = {};",
        "        if (res.header) {",
        "          var hk = Object.keys(res.header);",
        "          for (var i = 0; i < hk.length; i++) respHeaders[hk[i].toLowerCase()] = res.header[hk[i]];",
        "        }",
        "        var respBody = res.data;",
        "        resolve(new __WxResponse(respBody, {",
        "          status: res.statusCode,",
        "          statusText: '',",
        "          headers: respHeaders,",
        "          url: urlStr",
        "        }));",
        "      },",
        "      fail: function(err) {",
        "        reject(new TypeError('Network request failed: ' + (err.errMsg || err.message || '')));",
        "      }",
        "    });",
        "  });",
        "};",
        "",
        "var AbortController = function() {",
        "  this.signal = { aborted: false, addEventListener: function() {}, removeEventListener: function() {} };",
        "};",
        "AbortController.prototype.abort = function() { this.signal.aborted = true; };",
        "/* wx-polyfill-end */",
      ].join("\n");

      content = content.replace(
        '"use strict";',
        '"use strict";\n' + polyfill
      );
      fs.writeFileSync(vendorPath, content, "utf-8");
      console.log("[wx-polyfill] URL/URLSearchParams polyfill injected into vendor.js");
    },
  };
}

/**
 * 编译后自动复制 cloudfunctions 并注入 cloudfunctionRoot 到 project.config.json
 */
function wxCloudPlugin() {
  let outputDir = "";
  return {
    name: "wx-cloud",
    configResolved(config: any) {
      outputDir = config.build?.outDir || "dist/dev/mp-weixin";
    },
    closeBundle() {
      const cfSrc = path.resolve(__dirname, "cloudfunctions");
      if (!fs.existsSync(cfSrc)) return;

      // 复制 cloudfunctions 到输出目录
      const cfDst = path.resolve(outputDir, "cloudfunctions");
      fs.cpSync(cfSrc, cfDst, { recursive: true });
      console.log("[wx-cloud] cloudfunctions copied");

      // 生成原生 custom-tab-bar 组件
      const ctbDir = path.resolve(outputDir, "custom-tab-bar");
      if (!fs.existsSync(ctbDir)) fs.mkdirSync(ctbDir, { recursive: true });

      const ctbJs = `Component({
  data: { selected: 0 },
  methods: {
    switchTab: function(e) {
      var idx = parseInt(e.currentTarget.dataset.index, 10);
      var urls = ['/pages/index/index', '/pages/mine/index'];
      wx.switchTab({ url: urls[idx] });
    },
    onFabTap: function() {
      wx.showActionSheet({
        itemList: ['录入资产', '添加到期提醒'],
        success: function(res) {
          if (res.tapIndex === 0) wx.navigateTo({ url: '/pages/add/index' });
          else if (res.tapIndex === 1) wx.navigateTo({ url: '/pages/add-expiry/index' });
        }
      });
    }
  }
})`;

      const ctbWxml = `<view class="tab-wrap">
  <view class="tab-bar">
    <view class="tab-item {{selected===0?'active':''}}" data-index="0" bindtap="switchTab">
      <view class="icon-wrap">
        <view class="icon-dash">
          <view class="d-bar d-1"></view>
          <view class="d-bar d-2"></view>
          <view class="d-bar d-3"></view>
        </view>
      </view>
      <text class="tab-label">首页</text>
    </view>
    <view class="fab-zone">
      <view class="fab-btn" bindtap="onFabTap">
        <view class="fab-cross">
          <view class="fab-h"></view>
          <view class="fab-v"></view>
        </view>
      </view>
    </view>
    <view class="tab-item {{selected===1?'active':''}}" data-index="1" bindtap="switchTab">
      <view class="icon-wrap">
        <view class="icon-me">
          <view class="me-head"></view>
          <view class="me-body"></view>
        </view>
      </view>
      <text class="tab-label">我的</text>
    </view>
  </view>
  <view class="safe-bottom"></view>
</view>`;

      const ctbWxss = `.tab-wrap {
  position: relative;
}
.tab-bar {
  position: relative;
  display: flex;
  align-items: flex-end;
  height: 108rpx;
  padding: 0 16rpx;
  background-color: #FAFAF8;
  box-shadow: 0 -1rpx 16rpx rgba(44,44,44,0.05);
}
.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100rpx;
  padding-bottom: 4rpx;
}
.icon-wrap {
  width: 48rpx;
  height: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 2rpx;
}
.tab-label {
  font-size: 20rpx;
  color: #B0B0B0;
  font-weight: 500;
  letter-spacing: 1rpx;
}
.tab-item.active .tab-label {
  color: #3A5A40;
  font-weight: 700;
}

/* Dashboard icon */
.icon-dash {
  display: flex;
  align-items: flex-end;
  gap: 5rpx;
  height: 32rpx;
}
.d-bar {
  width: 8rpx;
  border-radius: 3rpx 3rpx 0 0;
  background-color: #B8B8B8;
}
.d-1 { height: 16rpx; }
.d-2 { height: 26rpx; }
.d-3 { height: 20rpx; }
.tab-item.active .d-1 { background-color: #A3B18A; }
.tab-item.active .d-2 { background-color: #3A5A40; }
.tab-item.active .d-3 { background-color: #588157; }

/* Me icon */
.icon-me {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.me-head {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background-color: #B8B8B8;
  margin-bottom: 4rpx;
}
.me-body {
  width: 26rpx;
  height: 12rpx;
  background-color: #B8B8B8;
  border-radius: 14rpx 14rpx 0 0;
}
.tab-item.active .me-head { background-color: #3A5A40; }
.tab-item.active .me-body { background-color: #3A5A40; }

/* FAB */
.fab-zone {
  width: 136rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.fab-btn {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: linear-gradient(145deg, #588157, #3A5A40);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 32rpx;
  box-shadow: 0 4rpx 20rpx rgba(58,90,64,0.3);
}
.fab-cross {
  position: relative;
  width: 28rpx;
  height: 28rpx;
}
.fab-h, .fab-v {
  position: absolute;
  background-color: #fff;
  border-radius: 2rpx;
}
.fab-h {
  width: 28rpx;
  height: 4rpx;
  top: 12rpx;
  left: 0;
}
.fab-v {
  width: 4rpx;
  height: 28rpx;
  top: 0;
  left: 12rpx;
}

.safe-bottom {
  background-color: #FAFAF8;
  height: constant(safe-area-inset-bottom);
  height: env(safe-area-inset-bottom);
}`;

      fs.writeFileSync(path.resolve(ctbDir, "index.js"), ctbJs, "utf-8");
      fs.writeFileSync(path.resolve(ctbDir, "index.wxml"), ctbWxml, "utf-8");
      fs.writeFileSync(path.resolve(ctbDir, "index.wxss"), ctbWxss, "utf-8");
      fs.writeFileSync(path.resolve(ctbDir, "index.json"), '{"component":true}', "utf-8");
      console.log("[wx-cloud] custom-tab-bar created");

      setTimeout(() => {
        const pcPath = path.resolve(outputDir, "project.config.json");
        if (fs.existsSync(pcPath)) {
          const pc = JSON.parse(fs.readFileSync(pcPath, "utf-8"));
          let changed = false;
          if (!pc.cloudfunctionRoot) {
            pc.cloudfunctionRoot = "cloudfunctions/";
            changed = true;
          }
          if (!pc.setting) pc.setting = {};
          if (pc.setting.ignoreDevUnusedFiles !== false) {
            pc.setting.ignoreDevUnusedFiles = false;
            changed = true;
          }
          if (pc.setting.ignoreUploadUnusedFiles !== false) {
            pc.setting.ignoreUploadUnusedFiles = false;
            changed = true;
          }
          if (changed) {
            fs.writeFileSync(pcPath, JSON.stringify(pc, null, 2), "utf-8");
            console.log("[wx-cloud] project.config.json patched (cloudfunctionRoot + ignoreUnusedFiles)");
          }
        }
      }, 2000);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [uni(), wxPolyfillPlugin(), wxCloudPlugin()],
});
