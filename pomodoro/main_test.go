package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestRootPage(t *testing.T) {
	request := httptest.NewRequest(http.MethodGet, "/", nil)
	response := httptest.NewRecorder()

	newRouter().ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("ステータスコードが不正です: got=%d want=%d", response.Code, http.StatusOK)
	}

	if contentType := response.Header().Get("Content-Type"); contentType != "text/html; charset=utf-8" {
		t.Fatalf("Content-Typeが不正です: %q", contentType)
	}

	body := response.Body.String()
	for _, text := range []string{"ポモドーロタイマー", "25:00", "今日の進捗", "開始", "リセット"} {
		if !strings.Contains(body, text) {
			t.Errorf("レスポンスに %q が含まれていません", text)
		}
	}
}

func TestUnknownPageReturnsNotFound(t *testing.T) {
	request := httptest.NewRequest(http.MethodGet, "/unknown", nil)
	response := httptest.NewRecorder()

	newRouter().ServeHTTP(response, request)

	if response.Code != http.StatusNotFound {
		t.Fatalf("ステータスコードが不正です: got=%d want=%d", response.Code, http.StatusNotFound)
	}
}

func TestStaticCSS(t *testing.T) {
	request := httptest.NewRequest(http.MethodGet, "/static/css/style.css", nil)
	response := httptest.NewRecorder()

	newRouter().ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("ステータスコードが不正です: got=%d want=%d", response.Code, http.StatusOK)
	}

	if contentType := response.Header().Get("Content-Type"); !strings.HasPrefix(contentType, "text/css") {
		t.Fatalf("Content-Typeが不正です: %q", contentType)
	}

	if !strings.Contains(response.Body.String(), ".timer-ring") {
		t.Error("レスポンスにタイマーリングのCSSが含まれていません")
	}
}

func TestStaticJavaScript(t *testing.T) {
	request := httptest.NewRequest(http.MethodGet, "/static/js/timer.js", nil)
	response := httptest.NewRecorder()

	newRouter().ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("ステータスコードが不正です: got=%d want=%d", response.Code, http.StatusOK)
	}

	if contentType := response.Header().Get("Content-Type"); !strings.HasPrefix(contentType, "text/javascript") {
		t.Fatalf("Content-Typeが不正です: %q", contentType)
	}

	if !strings.Contains(response.Body.String(), "class PomodoroTimer") {
		t.Error("レスポンスにPomodoroTimerクラスが含まれていません")
	}
}
