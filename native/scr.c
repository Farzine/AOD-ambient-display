/* AmbientDisplay.scr: the small program Windows starts as a screensaver.
 *   /s        runs "Ambient Display.exe --screensaver" from the same folder and waits for it
 *   /c        opens the settings window of the app
 *   /p <hwnd> draws a small clock in the preview box of the Windows screensaver dialog
 * The app is placed in a job, so it always ends when Windows ends the screensaver. */
#ifndef UNICODE
#define UNICODE
#endif
#include <windows.h>
#include <shellapi.h>
#include <wchar.h>

static BOOL start_app(const wchar_t *arg, BOOL wait) {
    wchar_t dir[MAX_PATH * 2], cmd[MAX_PATH * 2 + 128];
    DWORD n = GetModuleFileNameW(NULL, dir, MAX_PATH * 2);
    if (!n || n >= MAX_PATH * 2) return FALSE;
    wchar_t *slash = wcsrchr(dir, L'\\');
    if (!slash) return FALSE;
    *slash = 0;
    if (_snwprintf(cmd, MAX_PATH * 2 + 128, L"\"%ls\\Ambient Display.exe\" %ls", dir, arg) < 0) return FALSE;
    STARTUPINFOW si = { sizeof si };
    PROCESS_INFORMATION pi;
    HANDLE job = NULL;
    if (wait) {
        JOBOBJECT_EXTENDED_LIMIT_INFORMATION info = { 0 };
        info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
        job = CreateJobObjectW(NULL, NULL);
        if (job) SetInformationJobObject(job, JobObjectExtendedLimitInformation, &info, sizeof info);
    }
    if (!CreateProcessW(NULL, cmd, NULL, NULL, FALSE, CREATE_SUSPENDED, NULL, dir, &si, &pi)) return FALSE;
    if (job) AssignProcessToJobObject(job, pi.hProcess);
    ResumeThread(pi.hThread);
    if (wait) WaitForSingleObject(pi.hProcess, INFINITE);
    CloseHandle(pi.hThread);
    CloseHandle(pi.hProcess);
    return TRUE;
}

static LRESULT CALLBACK preview(HWND w, UINT m, WPARAM a, LPARAM b) {
    if (m == WM_TIMER) { if (!IsWindow(GetParent(w))) DestroyWindow(w); else InvalidateRect(w, NULL, FALSE); return 0; }
    if (m == WM_DESTROY) { PostQuitMessage(0); return 0; }
    if (m == WM_ERASEBKGND) return 1;
    if (m == WM_PAINT) {
        PAINTSTRUCT ps; RECT r; wchar_t t[32]; SYSTEMTIME now;
        HDC screen = BeginPaint(w, &ps);
        GetClientRect(w, &r);
        HDC dc = CreateCompatibleDC(screen);
        HBITMAP bmp = CreateCompatibleBitmap(screen, r.right, r.bottom), old = SelectObject(dc, bmp);
        for (int y = 0; y < r.bottom; y++) {
            RECT line = { 0, y, r.right, y + 1 };
            HBRUSH br = CreateSolidBrush(RGB(6 + 18 * y / r.bottom, 16 + 58 * y / r.bottom, 52 + 110 * y / r.bottom));
            FillRect(dc, &line, br); DeleteObject(br);
        }
        GetLocalTime(&now);
        _snwprintf(t, 32, L"%d:%02d", now.wHour % 12 ? now.wHour % 12 : 12, now.wMinute);
        HFONT f = CreateFontW(-r.bottom * 2 / 5, 0, 0, 0, FW_BOLD, 0, 0, 0, DEFAULT_CHARSET, 0, 0, ANTIALIASED_QUALITY, 0, L"Segoe UI"), of = SelectObject(dc, f);
        SetBkMode(dc, TRANSPARENT); SetTextColor(dc, RGB(255, 255, 255));
        DrawTextW(dc, t, -1, &r, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
        BitBlt(screen, 0, 0, r.right, r.bottom, dc, 0, 0, SRCCOPY);
        SelectObject(dc, of); DeleteObject(f); SelectObject(dc, old); DeleteObject(bmp); DeleteDC(dc);
        EndPaint(w, &ps);
        return 0;
    }
    return DefWindowProcW(w, m, a, b);
}

int WINAPI wWinMain(HINSTANCE inst, HINSTANCE prev, PWSTR line, int show) {
    (void)prev; (void)show;
    while (*line == L' ') line++;
    wchar_t c = (*line == L'/' || *line == L'-') ? towlower(line[1]) : 0;
    if (c == L's') return start_app(L"--screensaver", TRUE) ? 0 : 1;
    if (c == L'p') {
        const wchar_t *p = line + 2;
        while (*p && (*p < L'0' || *p > L'9')) p++;
        HWND parent = (HWND)(ULONG_PTR)_wcstoui64(p, NULL, 10);
        RECT r;
        if (!IsWindow(parent) || !GetClientRect(parent, &r)) return 1;
        WNDCLASSW wc = { 0 };
        wc.lpfnWndProc = preview; wc.hInstance = inst; wc.lpszClassName = L"AmbientPreview";
        RegisterClassW(&wc);
        HWND w = CreateWindowW(wc.lpszClassName, L"", WS_CHILD | WS_VISIBLE, 0, 0, r.right, r.bottom, parent, NULL, inst, NULL);
        if (!w) return 1;
        SetTimer(w, 1, 1000, NULL);
        MSG msg;
        while (GetMessageW(&msg, NULL, 0, 0) > 0) { TranslateMessage(&msg); DispatchMessageW(&msg); }
        return 0;
    }
    /* "/c" or a double click opens the settings */
    return start_app(L"--settings", FALSE) ? 0 : 1;
}
