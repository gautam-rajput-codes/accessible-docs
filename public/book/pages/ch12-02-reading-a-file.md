# Reading a File

> **In this page:**
> - Creating a sample text file to test your Rust program.
> - Using `fs::read_to_string` from the standard library to read file contents.
> - Running the program to verify it reads and prints the file correctly.

Now we will add code to read the file specified in the `file_path` argument. 

First, we need a sample file to test with. We will use a file with a small amount of text over multiple lines and some repeated words. Listing 12-3 contains an Emily Dickinson poem that works well.

Create a file named `poem.txt` at the root level of your project. Then, enter this poem:

**Listing 12-3 (poem.txt):** *A poem by Emily Dickinson makes a good test case.*

```text
I'm nobody! Who are you?
Are you nobody, too?
Then there's a pair of us - don't tell!
They'd banish us, you know.

How dreary to be somebody!
How public, like a frog
To tell your name the livelong day
To an admiring bog!
```

Next, open `src/main.rs` and update it to read the file, as shown in Listing 12-4.

**Listing 12-4 (src/main.rs):** *Reading the contents of the file specified by the second argument*

```rust
use std::env;
use std::fs;

fn main() {
    // --snip--
    println!("In file {file_path}");

    let contents = fs::read_to_string(file_path)
        .expect("Should have been able to read the file");

    println!("With text:\n{contents}");
}
```

*Note: This code uses `.expect()`, which will panic and stop the program if reading the file fails.*

## Understanding the Code

Let's break down how this code works:

* **`use std::fs;`**: We bring the file system module from the standard library into scope. We need this to handle files.
* **`fs::read_to_string(file_path)`**: In `main`, this function takes the file path, opens the file, and returns a `std::io::Result<String>` containing the file's contents.
* **`println!`**: We add a temporary print statement to show the value of `contents`. This lets us check that our program reads the file correctly so far.

## Running the Program

Let's test our code. Pass any string as the first argument (since we haven't built the search feature yet) and `poem.txt` as the second argument:

```console
$ cargo run -- the poem.txt
   Compiling minigrep v0.1.0 (file:///projects/minigrep)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.0s
     Running `target/debug/minigrep the poem.txt`
Searching for the
In file poem.txt
With text:
I'm nobody! Who are you?
Are you nobody, too?
Then there's a pair of us - don't tell!
They'd banish us, you know.

How dreary to be somebody!
How public, like a frog
To tell your name the livelong day
To an admiring bog!
```

## Why Refactoring is Next

Great! The code successfully read and printed the file contents. However, the code has a few minor flaws:

1. **Multiple responsibilities**: The `main` function currently handles multiple tasks. Functions are easier to read and maintain when each function has only one job.
2. **Error handling**: Error handling can be improved.

Right now, the program is small, so these flaws are easy to manage. But as the program grows, fixing them becomes harder. 

It is good practice to refactor early while the codebase is still small. We will refactor our code next!
