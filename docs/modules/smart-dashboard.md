# Tài liệu kỹ thuật: Smart Dashboard Module

Tài liệu này tổng hợp chi tiết về **Mục tiêu (Goal)**, **Kiến trúc (Architecture)**, và **Định nghĩa API (Contracts)** của module **Smart Dashboard** trong dự án GitNexus `p25002_the_creator`.

---

## 1. Mục tiêu & Nghiệp vụ (Goal & Scope)

**Smart Dashboard** (nằm tại router `/v2/smart-dashboard`) là module phân tích hiệu suất chiến dịch quảng cáo nâng cao. Module này tổng hợp dữ liệu thời gian thực từ các nguồn tracking API kết hợp với trợ lý ảo AI để cung cấp góc nhìn sâu sắc và tự động hóa việc đưa ra nhận định (insights).

Các tính năng cốt lõi bao gồm:
* **UA Overall**: Bảng phân tích KPI (Spend, CPD, ROAS...) dưới dạng so sánh kỳ trước/kỳ này và biểu đồ trực quan động (Spend/CPD/ROAS/CV...).
* **Performance Details**: Bảng thống kê chi tiết theo từng cấp độ thực thể quảng cáo (`campaign` - chiến dịch, `adset` - nhóm quảng cáo, `ad` - mẫu quảng cáo) có hỗ trợ tìm kiếm, phân trang, sắp xếp, gom nhóm (Group) và phân rã hiệu suất (Breakdown).
* **Campaign Insights (Custom Analysis)**: Cho phép người dùng cấu hình các thẻ phân tích riêng lẻ (lên tới 10 thẻ, lưu trữ cục bộ), tương tác trực tiếp với AI Agent (`daily_ua_manager`) qua kết nối Server-Sent Events (SSE) streaming để nhận các phân tích sâu rộng dạng gạch đầu dòng ngắn gọn về chiến dịch được chọn.

### ⚠️ Thay đổi Specs Quan trọng (Cập nhật 2026-05-21):
* **Loại bỏ bộ lọc Ad Account trong Breakdown và Performance Group**: Đối với tính năng *Phân tích Breakdown* và *Phân tích nhóm hiệu suất*, hệ thống không còn giới hạn lọc theo `ad_account_id` hoặc `manage_accounts`. 
* **Cơ chế gom hàng (Row-by-Row Append)**: Dữ liệu phân tách hoặc dữ liệu gom nhóm sẽ được tổng hợp trên toàn bộ các tài khoản quảng cáo của hệ thống và trả về nối đuôi theo từng dòng (append row-by-row), thay vì bị filter rút gọn ngay từ đầu.
* **Metric Preset mặc định khi hiển thị**: Khi người dùng tải trang hoặc khởi tạo các thẻ phân tích hiệu suất mới, metric preset mặc định ban đầu hiển thị trên giao diện (UI) sẽ là **CPI** thay vì **ROAS** như trước đây.

---

## 2. Kiến trúc Module (Architecture)

Kiến trúc của module được xây dựng dựa trên cơ chế phân lớp rõ ràng của Next.js (App Router), phân chia giữa lớp hiển thị (Pages, Components) và lớp dịch vụ/dữ liệu (Hooks, API Client).

```mermaid
graph TD
    A[Page: /v2/smart-dashboard] --> B[SmartDashboardPageComponent]
    B --> C1[UAOverallSection]
    B --> C2[SmartPerformanceDetails]
    B --> C3[SmartCreativeAnalysis]
    
    C1 --> D1[useDashboardApi - use-api-dashboard.ts]
    C2 --> D2[useDashboardApi - use-api-smart-dashboard.ts]
    C3 --> D2
    C3 --> D3[useCardInsightRuntime - use-card-insight.ts]
    
    D1 --> E1[Axios: /api/v1/dashboard/*]
    D2 --> E1
    D3 --> E2[Fetch/SSE: /api/v2/stream/*]
```

### 2.1 Cấu trúc thư mục & File
```
src/
├── app/(private)/v2/smart-dashboard/
│   ├── layout.tsx                      # Layout của module Smart Dashboard
│   └── page.tsx                        # Entry point render SmartDashboardPage
├── features/smart-dashboard/
│   ├── SmartDashboardPage.tsx          # Quản lý state bộ lọc, các thẻ insight và chuyển đổi tab
│   ├── SmartDashboardPage.test.tsx     # Bộ test UI và luồng chính
│   ├── components/
│   │   ├── SmartPerformanceDetails.tsx # Tab bảng thống kê hiệu suất thực thể chi tiết
│   │   ├── SmartCreativeAnalysis.tsx   # Tab thẻ phân tích chiến dịch bằng AI Agent
│   │   └── SmartCreativeAnalysis.test.tsx
│   └── hooks/
│       ├── use-card-insight.ts         # Hook kết nối SSE tới AI Agent sinh insight
│       └── use-card-insight.test.ts
└── lib/
    ├── type-dashboard.ts               # Định nghĩa các Interfaces/DTO dữ liệu Dashboard
    └── hooks/
        ├── use-api-smart-dashboard.ts  # Hook gọi API Dashboard nâng cao (hỗ trợ V2 Scope & ad-account filter)
        └── use-api-dashboard.ts        # Hook gọi API Dashboard cơ bản (legacy/fallback)
```

### 2.2 Quản lý State & Caching Cục bộ (Persistence)
Module sử dụng `localStorage` để lưu giữ trạng thái giữa các phiên làm việc của người dùng:
* `smart_dashboard_filters_v1`: Lưu trữ bộ lọc hiện tại gồm `game`, `geo`, `platform`.
* `smart_dashboard_creative_instances_v1`: Danh sách cấu hình các thẻ phân tích AI đang hoạt động (tối đa 10 thẻ).
* `smart_dashboard_perf_accounts_v1`: Tài khoản quảng cáo đang được chọn trong tab Performance Details.
* `smart_dashboard_insight_{instanceId}`: Cache kết quả insight dạng text được sinh ra bởi AI kèm theo snapshot cấu hình filter để tránh gọi lại API khi không đổi dữ liệu.

---

## 3. Khế ước API & Định nghĩa Dữ liệu (API Contracts)

Các kết nối API chia làm hai nhóm chính được cấu hình thông qua biến môi trường của host:
* `process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API`

---

### Group A: Dashboard Tracking API (`/api/v1/dashboard`)

#### 1. Tổng quan hiệu suất chiến dịch (`GET /overrall`)
* **Mô tả**: Trả về dữ liệu tóm tắt KPI thời kỳ hiện tại đối chiếu thời kỳ trước và mảng dữ liệu phân bổ theo ngày cho biểu đồ.
* **Request Params (Query)**:
  ```ts
  interface UaOverallRequestDto {
    geo?: string;
    platform?: string;
    channel?: string;
    app_name?: string;           // Tên game
    start_date: string;         // Định dạng: yyyy-MM-dd
    end_date: string;           // Định dạng: yyyy-MM-dd
    workspace_code?: string;
    ad_account_id?: string;
    manage_games?: string[];    // Danh sách game được quyền quản lý
  }
  ```
* **Response Body (`UaDashboardResponseDto`)**:
  ```ts
  interface UaDashboardResponseDto {
    kpiMetrics: {
      label: string;
      value: number;
      lastPeriod: number;
      changePct: number;
    }[];
    chartData: {
      date: string;
      spend: number;
      cpd: number;
      roas0: number;
      roas1: number;
      roas3: number;
      roas7: number;
      cv0: number;
      cv1: number;
      cv3: number;
      cv7: number;
    }[];
  }
  ```

#### 2. Phân tích Breakdown (`GET /breakdown`)
* **Mô tả**: Cung cấp dữ liệu hiệu suất phân nhỏ theo 3 khía cạnh: Địa lý (Geo), Kênh (Channel) và Nền tảng (Platform).
* **Request Params (Query)**:
  > [!IMPORTANT]
  > **Thay đổi Specs**: Tham số lọc tài khoản quảng cáo (`ad_account_id` / `manage_accounts`) đã được lược bỏ. API trả về toàn bộ dữ liệu thô tổng hợp nối đuôi nhau (append) theo từng dòng.
  ```ts
  interface UaBreakdownRequestDto {
    geo?: string;
    platform?: string;
    channel?: string;
    app_name?: string;
    role?: string;
    start_date: string;
    end_date: string;
  }
  ```
* **Response Body**:
  ```ts
  interface UaDashboardBreakdownAnalysisResponseDto {
    geo: Record<string, UaDashboardBreakdownAnalysis[]>;     // Danh sách phân tích địa lý dạng nối tiếp (append)
    channel: Record<string, UaDashboardBreakdownAnalysis[]>; // Danh sách phân tích kênh dạng nối tiếp (append)
    platform: Record<string, UaDashboardBreakdownAnalysis[]>;
  }
  ```

#### 3. Dữ liệu thực thể chi tiết (`GET /performance`)
* **Mô tả**: Trả về danh sách các chiến dịch, nhóm quảng cáo hoặc mẫu quảng cáo kèm các chỉ số hiệu suất chi tiết (Spend, CPI, ROAS, Install...).
* **Request Params (`UaPerformanceRequestDto`)**:
  ```ts
  interface UaPerformanceRequestDto extends UaOverallRequestDto {
    target_type: "campaign" | "adset" | "ad";
    page?: number;
    page_size?: number;
    search_name?: string;
    sort_by?: string;
    sort_order?: "asc" | "desc";
  }
  ```

#### 4. Phân tích nhóm hiệu suất (`POST /performance-group`)
* **Mô tả**: Gộp dữ liệu hiệu suất của nhiều thực thể quảng cáo khác nhau vào chung các nhóm tự định nghĩa.
* **Request Params (Query)**:
  > [!IMPORTANT]
  > **Thay đổi Specs**: Lược bỏ tham số lọc `ad_account_id` và `workspace_code` ở query string. Dữ liệu các thực thể trong nhóm được lấy tự động trên toàn hệ thống không lọc tài khoản.
  ```ts
  type UaPerformanceGroupRequestDto = Omit<UaPerformanceRequestDto, "page" | "page_size">;
  ```
* **Request Body**:
  ```ts
  interface UaPerformanceGroupRequestBody {
    group_params: {
      group_name: string;
      viewType: "campaign" | "adset" | "ad";
      target_ids: string[];
    }[];
  }
  ```

---

### Group B: AI Stream Agent API (`/api/v2`)

#### 1. Đăng ký Session (`POST /sessions`)
* **Request Body**:
  ```json
  {
    "session_id": "string",
    "tab_id": "string",
    "workspace_code": "string",
    "ad_account_id": "string"
  }
  ```

#### 2. Kích hoạt nhận Stream SSE (`GET /stream/sessions/{sessionId}`)
* **Query Params**: `tab_id={tabId}`

#### 3. Gửi Prompt phân tích cho Agent (`POST /stream/sessions/{sessionId}/messages`)
* **Query Params**: `agent=daily_ua_manager`
* **Request Body**:
  ```json
  {
    "content": "Prompt sinh từ dữ liệu dashboard...",
    "tab_id": "string",
    "metadata": {
      "streaming_v2": true,
      "source": "smart_dashboard_insight"
    }
  }
  ```

---

## 4. Quy tắc Nghiệp vụ Cascade & Ràng buộc

1. **Ràng buộc Phân quyền & Lọc (Workspace Cascade)**:
   * Khi đổi Bộ lọc Game chính trên thanh công cụ `FilterBar`, danh sách các tài khoản quảng cáo (`availableAdAccounts`) sẽ tự động được thu hẹp (cascade) để chỉ hiển thị các tài khoản thuộc workspace sở hữu game đó.
2. **Ngăn chặn xung đột dữ liệu Insight**:
   * Nếu người dùng thay đổi bộ lọc, thẻ insight sẽ tự động hiển thị trạng thái dữ liệu cũ (stale) kèm cảnh báo dữ liệu không khớp để người dùng chủ động click làm mới (Refresh).

---

## 5. Giải pháp Tùy chỉnh Prompt AI Agent (Hybrid Solution - Khuyên dùng)

Để giải quyết triệt để vấn đề làm nhiễu (pollution) endpoint stream `/messages` mà vẫn đảm bảo tính bảo mật của prompt template và giữ nguyên trải nghiệm stream thời gian thực (SSE), hệ thống áp dụng **Giải pháp Hybrid (Kết hợp Đồng bộ & Stream sạch)**.

### 5.1 Kiến trúc giải pháp
Giải pháp bao gồm hai bước phối hợp nhịp nhàng:
1. **Backend compile prompt (API REST thường - Đồng bộ):** Backend tiếp nhận cấu hình bộ lọc, tự động truy vấn dữ liệu hiệu suất, đọc template từ file manager và thực hiện nội suy (compile) thành prompt hoàn chỉnh dạng văn bản sạch gửi về cho Client.
2. **Client gửi Stream tin nhắn (API Stream SSE - Không làm nhiễu):** Client nhận prompt đã biên dịch sạch và gửi thẳng vào endpoint `/messages` để kích hoạt AI Agent stream phân tích theo thời gian thực.

```mermaid
graph TD
    A[Người dùng] -->|1. Click Phân tích| B[Smart Dashboard Client]
    B -->|2. POST filters & instance_id| C[API Biên dịch: /insights/compile-prompt]
    C -->|3. Đọc template .md| D[agent_workspace/custom_prompts/]
    C -->|4. Query DB & Nội suy số liệu| C
    C -->|5. Trả về compiled_prompt dạng text| B
    B -->|6. POST compiled_prompt qua 'content'| E[Stream API: /messages]
    E -->|7. Stream SSE từng chữ về| B
```

### 5.2 Khế ước API bổ sung (API Contracts)

#### 1. Endpoint Biên dịch Prompt (`POST /api/v1/dashboard/insights/compile-prompt`)
* **Mô tả:** Tiếp nhận cấu hình bộ lọc, truy vấn số liệu thực tế, đọc template markdown tương ứng và biên dịch (interpolate) thành một prompt phân tích hoàn chỉnh.
* **Request Body (`CompilePromptRequestDto`):**
  ```ts
  interface CompilePromptRequestDto {
    instance_id: string;        // Xác định file template: card_{instanceId}.md
    view_type: "campaign" | "adset" | "ad";
    metric_preset?: "cpi" | "roas"; // Mặc định: "cpi" (thay vì "roas" như trước đây)
    filters: {
      game?: string;
      geo?: string;
      platform?: string;
    };
    date_range: {
      from: string;             // yyyy-MM-dd
      to: string;               // yyyy-MM-dd
    };
  }
  ```
* **Response Body (`CompilePromptResponseDto`):**
  ```ts
  interface CompilePromptResponseDto {
    success: boolean;
    compiled_prompt: string;    // Chuỗi prompt hoàn chỉnh đã được nội suy dữ liệu dạng Markdown
  }
  ```

---

### 5.3 Quy trình xử lý chi tiết tại Backend (Backend Compile Logic)

Khi nhận request tới `POST /api/v1/dashboard/insights/compile-prompt`, Backend thực hiện tuần tự các bước sau:

1. **Xác định file template:**
   Đọc tệp tin tại đường dẫn `agent_workspace/custom_prompts/card_{instanceId}.md`. Nếu tệp không tồn tại, tự động fallback về prompt template mặc định định nghĩa sẵn trong hệ thống.
2. **Truy vấn số liệu:**
   Dựa trên `filters` và `date_range`, Backend tự động truy vấn dữ liệu hiệu suất của các thực thể từ database/tracking API tương tự như logic của bảng Dashboard (giúp Client không cần truyền mảng `rows` thô khổng lồ qua mạng, tối ưu băng thông).
3. **Nội suy dữ liệu (Interpolation):**
   Backend định dạng danh sách thực thể thành chuỗi văn bản sạch (`topRows`) và thay thế các placeholder trong file template:
   * `{viewType}` -> `view_type`
   * `{metricPreset}` -> `metric_preset` (Mặc định sử dụng `"cpi"` nếu trường này không được truyền lên từ Client)
   * `{game}`, `{geo}`, `{platform}` -> các bộ lọc tương ứng.
   * `{dateFrom}`, `{dateTo}` -> khoảng thời gian.
   * `{topRows}` -> Chuỗi bảng số liệu định dạng sạch.
4. **Phản hồi:** Trả chuỗi prompt đã hoàn thiện về cho Client.

---

### 5.4 Luồng tích hợp Stream tại Client (Clean Streaming Payload)

Sau khi nhận được `compiled_prompt` từ API biên dịch, Client gửi yêu cầu stream trực tiếp đến endpoint stream tin nhắn hiện tại:
* **Endpoint:** `POST /api/v2/stream/sessions/{sessionId}/messages?agent=daily_ua_manager`
* **Payload Request cực kỳ tinh gọn và sạch sẽ:**
  ```json
  {
    "content": "Hãy phân tích hiệu suất chiến dịch iOS tại VN từ 2026-05-01 đến 2026-05-14...\n1. Campaign A | Spend=1500 | CPI=0.85\n2. Campaign B | Spend=820 | CPI=1.10",
    "tab_id": "globalChat.tabId",
    "metadata": {
      "streaming_v2": true,
      "source": "smart_dashboard_insight"
    }
  }
  ```

#### **Đánh giá ưu việt của giải pháp Hybrid:**
* **Bảo mật tuyệt đối:** Prompt template và dữ liệu thô được xử lý hoàn toàn ở Backend, tránh bị lộ sang phía Client.
* **Không làm nhiễu Stream Endpoint:** Payload của `/messages` hoàn toàn sạch sẽ, không chứa `rows` hay metadata cồng kềnh.
* **Tối ưu mã nguồn:** Backend không cần viết bất kỳ cổng kết nối SSE stream mới nào mà tái sử dụng 100% cơ chế stream tin nhắn sẵn có.
