package main

import (
	"html/template"
	"log"
	"net/http"
)

func newRouter() http.Handler {
	mux := http.NewServeMux()

	pageTemplate := template.Must(template.ParseFiles("templates/index.html"))

	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}

		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		if err := pageTemplate.Execute(w, nil); err != nil {
			http.Error(w, "ページの表示に失敗しました", http.StatusInternalServerError)
		}
	})

	mux.Handle("/static/", http.StripPrefix("/static/", http.FileServer(http.Dir("static"))))

	return mux
}

func main() {
	log.Println("ポモドーロタイマーを http://localhost:8080 で起動します")
	log.Fatal(http.ListenAndServe(":8080", newRouter()))
}
