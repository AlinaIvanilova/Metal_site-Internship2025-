require 'sinatra'
require 'json'

get '/' do
  erb :index
end

post '/send' do
  name = params[:name]
  phone = params[:phone]

  # Логування заявки
  puts "Нова заявка: #{name}, телефон: #{phone}"

  # Повертаємо JSON відповідь для AJAX запиту
  content_type :json
  { success: true, message: "Дякуємо! Ми отримали вашу заявку та зв'яжемося з вами найближчим часом." }.to_json
end