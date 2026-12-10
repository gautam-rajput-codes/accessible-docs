# Final Project: Building a Multithreaded Web Server

> **In this page:**
> - An overview of our final project: building a multithreaded web server from scratch.
> - The 5-step plan: learning TCP/HTTP basics, listening for connections, parsing requests, crafting responses, and adding a thread pool.
> - Important notes on why we build it manually for learning rather than using production crates or `async/await`.

## Introduction

We have reached the end of the book! In this final chapter, we will build one more project together. This project demonstrates concepts from the final chapters and reviews earlier lessons.

We will build a simple web server that says "Hello!". Figure 21-1 shows what it looks like in a web browser.

## Our Plan

Here is our plan for building the web server:

1. Learn a bit about TCP and HTTP.
2. Listen for TCP connections on a socket.
3. Parse a small number of HTTP requests.
4. Create a proper HTTP response.
5. Improve the throughput of our server with a thread pool.

![Screenshot of a web browser visiting the address 127.0.0.1:8080 displaying a webpage with the text content “Hello! Hi from Rust”](img/trpl21-01.png)

*Figure 21-1: Our final shared project*

## Important Details Before We Start

Before we begin, keep two important details in mind:

1. **Why we build it manually:** The method we use is not the absolute best way to build a production web server in Rust. The [crates.io](https://crates.io/) registry contains many production-ready crates that provide complete web servers and thread pools. However, our goal here is to help you learn, not to take the easy route. Because Rust is a systems programming language, you can choose your level of abstraction and work at a lower level than what is practical in other languages.

2. **No `async` and `await`:** We will not use `async` and `await` in this chapter. Building a thread pool is already a big challenge on its own! Even so, we will point out how `async` and `await` relate to these same problems. As we saw in Chapter 17, many async runtimes use thread pools under the hood to manage their work.

By writing the basic HTTP server and thread pool manually, you will learn the core ideas and techniques behind the libraries you might use in future projects.
