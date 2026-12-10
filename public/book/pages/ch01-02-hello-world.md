# Hello, World!

> **In this page:**
> - How to create a project directory and write your first Rust file (`main.rs`).
> - How to compile and run your Rust program using the terminal.
> - The basic anatomy of a Rust program, including the `main` function and the `println!` macro.

Now that you have installed Rust, it is time to write your first Rust program. 

It is a tradition when learning a new programming language to write a small program that prints the text `Hello, world!` to the screen. We will do the same here!

> **Note:** This book assumes you know the basics of using the command line. Rust works with any editor or IDE (Integrated Development Environment). If you prefer using an IDE instead of the command line, feel free to use your favorite one. Many IDEs support Rust. You can check your IDE’s documentation for details. The Rust team focuses on great IDE support through a tool called `rust-analyzer`. See [Appendix D][devtools] for more details.

<!-- Old headings. Do not remove or links may break. -->
<a id="creating-a-project-directory"></a>

## Project Directory Setup

First, you will create a folder (directory) to store your Rust code. 

Rust does not care where your code lives. However, for the exercises and projects in this book, we suggest making a `projects` folder in your home folder and keeping all your projects there.

Open a terminal and run the following commands to create a `projects` folder and a subfolder named `hello_world` for your first project.

If you are using **Linux**, **macOS**, or **PowerShell on Windows**, enter these commands:

```console
$ mkdir ~/projects
$ cd ~/projects
$ mkdir hello_world
$ cd hello_world
```

If you are using **Windows CMD**, enter these commands:

```cmd
> mkdir "%USERPROFILE%\projects"
> cd /d "%USERPROFILE%\projects"
> mkdir hello_world
> cd hello_world
```

<!-- Old headings. Do not remove or links may break. -->
<a id="writing-and-running-a-rust-program"></a>

## Writing and Running a Rust Program

Next, create a new source code file and name it `main.rs`. 

Rust source files always end with the `.rs` extension. If your filename has more than one word, use an underscore (`_`) to separate them. For example, use `hello_world.rs` instead of `helloworld.rs`.

Now, open the `main.rs` file you just created and type the code from **Listing 1-1**.

**Listing 1-1 (main.rs):** *A program that prints `Hello, world!`*
```rust
fn main() {
    println!("Hello, world!");
}
```

Save the file and return to your terminal window in the `~/projects/hello_world` directory. 

If you are on **Linux or macOS**, enter these commands to compile and run your file:

```console
$ rustc main.rs
$ ./main
Hello, world!
```

If you are on **Windows**, enter `.\main` instead of `./main`:

```powershell
> rustc main.rs
> .\main
Hello, world!
```

No matter which operating system you use, the text `Hello, world!` should appear in your terminal. 

If you do not see this output, check the [“Troubleshooting”][troubleshooting] section of the installation guide for help.

If `Hello, world!` printed successfully, congratulations! You have officially written your first Rust program. That makes you a Rust programmer—welcome!

<!-- Old headings. Do not remove or links may break. -->
<a id="anatomy-of-a-rust-program"></a>

## The Anatomy of a Rust Program

Let’s review the “Hello, world!” program line by line. Here is the first part of the code:

```rust
fn main() {

}
```

These lines define a function named `main`. 

The `main` function is special. It is always the first code that runs in every executable Rust program. 

The first line declares a function named `main` that takes no inputs (parameters) and returns nothing. If a function took parameters, they would go inside the parentheses `()`.

The function body is wrapped in curly brackets (`{}`). Rust requires curly brackets around all function bodies. It is good style to place the opening curly bracket on the same line as the function declaration, with a single space before it.

> **Note:** If you want your code to follow a standard style across all Rust projects, you can use an automatic tool called `rustfmt`. This tool formats your code in a standard style (learn more about `rustfmt` in [Appendix D][devtools]). The Rust team includes `rustfmt` with the standard Rust installation, so it should already be installed on your computer!

The body of the `main` function contains this line of code:

```rust
println!("Hello, world!");
```

This line does all the work in our program: it prints text to the screen. There are three important details to notice here:

1. **The exclamation mark (`!`):** `println!` calls a Rust *macro*. If it called a regular function instead, it would be written as `println` (without the `!`). Macros are a way to write code that generates other code. We will discuss macros in more detail in [Chapter 20][ch20-macros]. For now, just remember that using a `!` means you are calling a macro instead of a normal function. Macros do not always follow the same rules as functions.
2. **The string:** `"Hello, world!"` is a string of text. We pass this string as an argument to `println!`, and the program prints it to the screen.
3. **The semicolon (`;`):** We end the line with a semicolon to show that this instruction is finished and the next one can begin. Most lines of Rust code end with a semicolon.

<!-- Old headings. Do not remove or links may break. -->
<a id="compiling-and-running-are-separate-steps"></a>

## Compilation and Execution

You just ran your new program. Let’s look closer at how the process works.

Before you can run a Rust program, you must **compile** it using the Rust compiler. You do this by running the `rustc` command and giving it the name of your source file, like this:

```console
$ rustc main.rs
```

If you have experience with C or C++, this command is similar to `gcc` or `clang`. 

When compilation succeeds, Rust creates a binary executable file.

On **Linux, macOS, and PowerShell on Windows**, you can see the newly created files by running the `ls` command in your terminal:

```console
$ ls
main  main.rs
```

On Linux and macOS, you see two files (`main` and `main.rs`). 

If you use **CMD on Windows**, run the `dir /B` command instead:

```cmd
> dir /B %= the /B option says to only show the file names =%
main.exe
main.pdb
main.rs
```

This output shows:
- Your source code file (`main.rs`).
- The executable file (`main.exe` on Windows, or `main` on Linux and macOS).
- On Windows, a file with debugging information (`.pdb`).

To run the executable program, use this command:

```console
$ ./main # or .\main on Windows
```

If your `main.rs` file contains the “Hello, world!” program, this command prints `Hello, world!` to your terminal.

If you are familiar with dynamic programming languages like Ruby, Python, or JavaScript, you might not be used to compiling and running programs as separate steps. 

Rust is an **ahead-of-time compiled** language. This means you can compile your program, give the resulting executable file to someone else, and they can run it without having Rust installed on their computer. 

In contrast, if you share a `.rb`, `.py`, or `.js` file with someone, they must have Ruby, Python, or JavaScript installed to run it. However, dynamic languages usually let you run code with a single command without a separate compilation step. Every language design involves trade-offs.

Using `rustc` directly is fine for simple programs. As your projects grow, you will want a tool to manage build options and make it easy to share your code. 

Next, we will introduce you to **Cargo**, the official Rust package manager, which will help you build real-world Rust programs.

[troubleshooting]: ch01-01-installation.html#troubleshooting
[devtools]: appendix-04-useful-development-tools.html
[ch20-macros]: ch20-05-macros.html
