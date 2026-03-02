// Sample TypeScript file for testing CodeSensei analysis

var oldStyleVar = "hello";

function processData(data: any) {
  console.log(data);

  if (data.name == "test") {
    return true;
  }

  return false;
}

function fetchData(url: string, callback: Function) {
  fetch(url, function(err: Error, res: any) {
    if (err) {
      callback(err);
    } else {
      fetch(res.nextUrl, function(err2: Error, res2: any) {
        callback(null, res2);
      });
    }
  });
}
