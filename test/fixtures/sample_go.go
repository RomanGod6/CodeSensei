package main

import (
	"fmt"
	"os"
)

func main() {
	data, _ := os.ReadFile("config.json")
	fmt.Println(string(data))
}

func init() {
	fmt.Println("initializing")
}

func riskyOperation() {
	panic("something went wrong")
}
