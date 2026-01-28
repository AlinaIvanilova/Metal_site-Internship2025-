require 'sinatra'

get '/' do
  erb :index
end
post '/send' do
  name = params[:name]
  phone = params[:phone]
  puts "Нова заявка: #{name}, телефон: #{phone}"
  "Дякуємо, ми з вами зв'яжемося!"
  # HTML-відповідь з кнопкою назад
  <<-HTML
  <h1>Дякуємо, ми з вами зв'яжемося!</h1>
  <a href="/">← Назад на головну</a>
  HTML
end
