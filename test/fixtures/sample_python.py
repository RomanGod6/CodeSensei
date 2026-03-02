# Sample Python file for testing CodeSensei analysis

def find_duplicates(items):
    duplicates = []
    for i in items:
        for j in items:
            if i == j and i not in duplicates:
                duplicates.append(i)
    return duplicates


def process_data(data=[]):
    data.append("item")
    return data


def read_file(path):
    f = open(path, 'r')
    content = f.read()
    f.close()
    return content


try:
    result = 1 / 0
except:
    print("error")


if type(x) == int:
    print("is int")
